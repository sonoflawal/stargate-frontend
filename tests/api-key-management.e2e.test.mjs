import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

test('API key management flow - create, rename, copy secret, scope selection, revoke', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(`${BASE_URL}/dashboard/developers/api-keys`, { waitUntil: 'networkidle' });

    const createButton = page.locator('[data-testid="create-api-key-button"]');
    await createButton.waitFor({ timeout: 5000 });
    await createButton.click();

    const createForm = page.locator('[data-testid="create-api-key-form"]');
    await createForm.waitFor({ timeout: 5000 });

    await page.locator('[data-testid="create-api-key-name"]').fill('Playwright Test Key');
    await page.locator('[data-testid="create-api-key-scopes"]').fill('invoices:read, invoices:write');
    await page.locator('[data-testid="create-api-key-submit"]').click();

    const secretPanel = page.locator('[data-testid="api-key-secret"]');
    await secretPanel.waitFor({ timeout: 5000 });
    const secretText = await secretPanel.textContent();
    assert.ok(secretText && secretText.length > 0, 'Secret should be displayed after key creation');

    await page.locator('[data-testid="copy-api-key-secret"]').click();
    await page.waitForTimeout(500);
    const modalClosed = await page.locator('[data-testid="api-key-secret"]').isHidden().catch(() => false);
    assert.ok(modalClosed, 'Secret modal should close after copying');

    const createdKey = page.locator('div[data-testid^="api-key-row-"]:has-text("Playwright Test Key")');
    await createdKey.waitFor({ timeout: 5000 });
    assert.ok(await createdKey.isVisible(), 'Created API key should appear in the list');

    await createdKey.locator('[data-testid^="rename-api-key-"]').click();
    await page.locator('[data-testid="rename-api-key-name"]').fill('Renamed Playwright Key');
    await page.locator('[data-testid="rename-api-key-submit"]').click();

    const renamedKey = page.locator('div[data-testid^="api-key-row-"]:has-text("Renamed Playwright Key")');
    await renamedKey.waitFor({ timeout: 5000 });
    assert.ok(await renamedKey.isVisible(), 'Renamed API key should appear in the list');

    await renamedKey.locator('[data-testid^="revoke-api-key-"]').click();
    await page.locator('button:has-text("Confirm")').click();

    await page.waitForTimeout(1000);
    const deletedKey = page.locator('div[data-testid^="api-key-row-"]:has-text("Renamed Playwright Key")');
    const isDeletedVisible = await deletedKey.isVisible().catch(() => false);
    assert.ok(!isDeletedVisible, 'Revoked API key should no longer be visible');
  } finally {
    await context.close();
    await browser.close();
  }
});
