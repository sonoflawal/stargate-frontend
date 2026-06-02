/**
 * Playwright e2e tests for the KYC document upload flow.
 * Covers: type dropdown selection, file selection, submission, and confirmation screen.
 *
 * Requires a running dev server (BASE_URL env var, default http://localhost:3000).
 * The test mocks the KYC API endpoints so no real backend is needed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const KYC_URL = `${BASE_URL}/dashboard/kyc`;

/** Create a tiny fake PDF in a temp dir for the file-input tests. */
function fakePdfPath() {
  const dir = resolve(tmpdir(), 'stargate-e2e');
  mkdirSync(dir, { recursive: true });
  const p = resolve(dir, 'test-doc.pdf');
  writeFileSync(p, '%PDF-1.4 fake content for e2e test');
  return p;
}

async function setupPage(browser) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // Intercept KYC API calls so the test is self-contained.
  await page.route('**/api/kyc/submission', (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await page.route('**/api/kyc/documents', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'doc_test_001', file_name: 'test-doc.pdf', document_type: 'passport' }),
    }),
  );
  await page.route('**/api/kyc/submit', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'pending' }) }),
  );

  return { ctx, page };
}

test('KYC – document type selection navigates to upload step', async () => {
  const browser = await chromium.launch({ headless: true });
  const { ctx, page } = await setupPage(browser);

  await page.goto(KYC_URL, { waitUntil: 'networkidle' });

  // Step 1: type selection grid should be visible
  const passportBtn = page.getByRole('button', { name: /passport/i });
  await passportBtn.waitFor({ state: 'visible', timeout: 10_000 });
  await passportBtn.click();

  // Should advance to upload step
  await page.waitForSelector('text=Upload Document', { timeout: 5_000 });

  await ctx.close();
  await browser.close();
});

test('KYC – file selection and upload advances to review step', async () => {
  const browser = await chromium.launch({ headless: true });
  const { ctx, page } = await setupPage(browser);
  const pdfPath = fakePdfPath();

  await page.goto(KYC_URL, { waitUntil: 'networkidle' });

  // Select document type
  await page.getByRole('button', { name: /passport/i }).waitFor({ state: 'visible', timeout: 10_000 });
  await page.getByRole('button', { name: /passport/i }).click();
  await page.waitForSelector('text=Upload Document', { timeout: 5_000 });

  // Upload file via hidden input
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(pdfPath);

  // Continue button should become enabled and advance to review
  const continueBtn = page.getByRole('button', { name: /continue/i });
  await continueBtn.waitFor({ state: 'visible', timeout: 5_000 });
  await continueBtn.click();

  await page.waitForSelector('text=Review', { timeout: 5_000 });

  await ctx.close();
  await browser.close();
});

test('KYC – submission shows confirmation screen', async () => {
  const browser = await chromium.launch({ headless: true });
  const { ctx, page } = await setupPage(browser);
  const pdfPath = fakePdfPath();

  await page.goto(KYC_URL, { waitUntil: 'networkidle' });

  // Walk through all steps
  await page.getByRole('button', { name: /passport/i }).waitFor({ state: 'visible', timeout: 10_000 });
  await page.getByRole('button', { name: /passport/i }).click();
  await page.waitForSelector('text=Upload Document', { timeout: 5_000 });

  await page.locator('input[type="file"]').setInputFiles(pdfPath);

  await page.getByRole('button', { name: /continue/i }).waitFor({ state: 'visible', timeout: 5_000 });
  await page.getByRole('button', { name: /continue/i }).click();
  await page.waitForSelector('text=Review', { timeout: 5_000 });

  // Submit
  const submitBtn = page.getByRole('button', { name: /submit kyc/i });
  await submitBtn.waitFor({ state: 'visible', timeout: 5_000 });
  await submitBtn.click();

  // Confirmation screen
  await page.waitForSelector('text=KYC Submitted Successfully', { timeout: 8_000 });

  await ctx.close();
  await browser.close();
});

test('KYC – invalid file type shows error', async () => {
  const browser = await chromium.launch({ headless: true });
  const { ctx, page } = await setupPage(browser);

  // Override upload route to return an error for this test
  await page.route('**/api/kyc/documents', (route) =>
    route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid file type' }) }),
  );

  const dir = resolve(tmpdir(), 'stargate-e2e');
  mkdirSync(dir, { recursive: true });
  const badFile = resolve(dir, 'bad.exe');
  writeFileSync(badFile, 'MZ fake exe');

  await page.goto(KYC_URL, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /passport/i }).waitFor({ state: 'visible', timeout: 10_000 });
  await page.getByRole('button', { name: /passport/i }).click();
  await page.waitForSelector('text=Upload Document', { timeout: 5_000 });

  await page.locator('input[type="file"]').setInputFiles(badFile);

  // Error message should appear
  await page.waitForSelector('text=Please upload an image or PDF file', { timeout: 5_000 });

  await ctx.close();
  await browser.close();
});
