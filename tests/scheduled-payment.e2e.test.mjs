/**
 * Playwright e2e tests for the scheduled payment UI.
 * Covers: date picker, recipient address book selection, amount entry, and confirmation.
 *
 * Requires a running dev server (BASE_URL env var, default http://localhost:3000).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const PAGE_URL = `${BASE_URL}/dashboard/scheduled-payments`;

/** Tomorrow's date in YYYY-MM-DD format (required by <input type="date">). */
function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

async function openModal(page) {
  await page.goto(PAGE_URL, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /schedule payment/i }).first().click();
  await page.waitForSelector('text=Schedule Payment', { timeout: 5_000 });
}

test('Scheduled payment – modal opens with recipient address book', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  // Address book should list pre-seeded recipients
  await page.waitForSelector('text=Alice Johnson', { timeout: 5_000 });
  await page.waitForSelector('text=Bob Smith', { timeout: 5_000 });

  await browser.close();
});

test('Scheduled payment – recipient selection highlights chosen entry', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  const aliceBtn = page.getByRole('button', { name: /alice johnson/i });
  await aliceBtn.waitFor({ state: 'visible', timeout: 5_000 });
  await aliceBtn.click();

  // Selected recipient button should carry the active border class
  const cls = await aliceBtn.getAttribute('class');
  assert.ok(cls?.includes('border-violet'), 'Selected recipient should have violet border');

  await browser.close();
});

test('Scheduled payment – date picker accepts a future date', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  const dateInput = page.locator('input[type="date"]');
  await dateInput.fill(tomorrow());

  const value = await dateInput.inputValue();
  assert.equal(value, tomorrow(), 'Date input should hold the entered date');

  await browser.close();
});

test('Scheduled payment – amount entry accepts positive number', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  const amountInput = page.locator('input[type="number"]');
  await amountInput.fill('250');

  const value = await amountInput.inputValue();
  assert.equal(value, '250', 'Amount input should hold the entered value');

  await browser.close();
});

test('Scheduled payment – full flow adds payment to the list', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  // Select recipient
  await page.getByRole('button', { name: /alice johnson/i }).waitFor({ state: 'visible', timeout: 5_000 });
  await page.getByRole('button', { name: /alice johnson/i }).click();

  // Enter amount
  await page.locator('input[type="number"]').fill('750');

  // Pick date
  await page.locator('input[type="date"]').fill(tomorrow());

  // Pick time
  await page.locator('input[type="time"]').fill('10:00');

  // Select recurring = Monthly
  await page.getByRole('button', { name: /monthly/i }).click();

  // Confirm
  await page.getByRole('button', { name: /^schedule payment$/i }).last().click();

  // Modal should close and new payment should appear in the list
  await page.waitForSelector('text=750.00 USDC', { timeout: 5_000 });

  await browser.close();
});

test('Scheduled payment – validation error when required fields are missing', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await openModal(page);

  // Click confirm without filling anything
  await page.getByRole('button', { name: /^schedule payment$/i }).last().click();

  await page.waitForSelector('text=Please fill in all required fields', { timeout: 5_000 });

  await browser.close();
});
