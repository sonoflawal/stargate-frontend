/**
 * Visual regression tests for the widget SDK across browser engines.
 * Runs screenshot tests in Chromium, Firefox, and WebKit via Playwright.
 *
 * Snapshots are stored in tests/__snapshots__/widget/ and committed to source control.
 * First run creates baselines; subsequent runs compare against them.
 *
 * To update baselines:
 *   UPDATE_SNAPSHOTS=1 node --test tests/widget-visual-regression.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const SNAPSHOT_DIR = resolve(__dirname, '__snapshots__', 'widget');
const UPDATE = process.env.UPDATE_SNAPSHOTS === '1';
const DIFF_THRESHOLD = 500;

if (!existsSync(SNAPSHOT_DIR)) mkdirSync(SNAPSHOT_DIR, { recursive: true });

const BROWSERS = [
  { name: 'chromium', launcher: chromium },
  { name: 'firefox',  launcher: firefox  },
  { name: 'webkit',   launcher: webkit   },
];

/** Widget embed page routes to screenshot. */
const WIDGET_ROUTES = [
  { label: 'widget-pay',     path: '/pay/demo_invoice_id' },
  { label: 'widget-success', path: '/pay/demo_invoice_id/success' },
];

const VIEWPORT = { width: 480, height: 700 };

function countDifferentBytes(a, b) {
  if (a.length !== b.length) return Math.max(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
  return diff;
}

for (const { name: browserName, launcher } of BROWSERS) {
  for (const { label, path } of WIDGET_ROUTES) {
    const snapshotName = `${label}-${browserName}.png`;
    const snapshotPath = resolve(SNAPSHOT_DIR, snapshotName);

    test(`widget visual regression – ${label} in ${browserName}`, async () => {
      const browser = await launcher.launch({ headless: true });
      const page = await browser.newPage();

      await page.setViewportSize(VIEWPORT);
      await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const screenshot = await page.screenshot({ fullPage: true });
      await browser.close();

      if (UPDATE || !existsSync(snapshotPath)) {
        writeFileSync(snapshotPath, screenshot);
        return; // baseline written, nothing to compare
      }

      const baseline = readFileSync(snapshotPath);
      const diffBytes = countDifferentBytes(baseline, screenshot);

      assert.ok(
        diffBytes <= DIFF_THRESHOLD,
        `Widget visual regression on "${label}" in ${browserName}: ` +
          `${diffBytes} bytes differ (threshold: ${DIFF_THRESHOLD}). ` +
          `Run with UPDATE_SNAPSHOTS=1 to update the baseline.`,
      );
    });
  }
}
