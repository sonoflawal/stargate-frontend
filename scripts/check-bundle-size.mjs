/**
 * Bundle size regression check.
 * Fails if the widget bundle or the main dashboard JS bundle exceeds defined limits.
 *
 * Limits:
 *   Widget bundle  (dist/stargate-widget.js)  : 50 KB
 *   Dashboard page (largest .next/static chunk): 500 KB
 *
 * Usage:
 *   node scripts/check-bundle-size.mjs
 */

import { statSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const LIMITS = [
  {
    label: 'Widget bundle (dist/stargate-widget.js)',
    path: resolve(ROOT, 'dist', 'stargate-widget.js'),
    maxBytes: 50 * 1024, // 50 KB
  },
];

// Find the largest JS chunk in .next/static/chunks
const chunksDir = resolve(ROOT, '.next', 'static', 'chunks');
try {
  const chunks = readdirSync(chunksDir).filter((f) => f.endsWith('.js'));
  if (chunks.length > 0) {
    const largest = chunks
      .map((f) => ({ f, size: statSync(resolve(chunksDir, f)).size }))
      .sort((a, b) => b.size - a.size)[0];
    LIMITS.push({
      label: `Dashboard largest chunk (.next/static/chunks/${largest.f})`,
      path: resolve(chunksDir, largest.f),
      maxBytes: 500 * 1024, // 500 KB
    });
  }
} catch {
  // .next not built yet — skip dashboard check
}

let failed = false;

for (const { label, path, maxBytes } of LIMITS) {
  let size;
  try {
    size = statSync(path).size;
  } catch {
    console.error(`MISSING  ${label}\n         File not found: ${path}`);
    failed = true;
    continue;
  }

  const kb = (size / 1024).toFixed(2);
  const limitKb = (maxBytes / 1024).toFixed(0);

  if (size > maxBytes) {
    console.error(`FAIL     ${label}\n         ${kb} KB > ${limitKb} KB limit`);
    failed = true;
  } else {
    console.log(`PASS     ${label}\n         ${kb} KB (limit: ${limitKb} KB)`);
  }
}

if (failed) process.exit(1);
