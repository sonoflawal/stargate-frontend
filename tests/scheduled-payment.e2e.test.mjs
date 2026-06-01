import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

test('scheduled payment - date picker allows selecting future dates', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Wait for and click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Find the date input
  const dateInput = page.locator('input[type="date"]');
  await dateInput.waitFor({ state: 'visible' });

  // Set a future date
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 7); // 7 days from now
  const dateString = futureDate.toISOString().split('T')[0]; // YYYY-MM-DD format

  await dateInput.fill(dateString);

  // Verify the date was set
  const dateValue = await dateInput.inputValue();
  assert.strictEqual(dateValue, dateString, 'Date picker should accept and display the selected future date');

  await context.close();
  await browser.close();
});

test('scheduled payment - time picker allows selecting specific time', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Find the time input
  const timeInput = page.locator('input[type="time"]');
  await timeInput.waitFor({ state: 'visible' });

  // Verify default time is set to 12:00
  const defaultTime = await timeInput.inputValue();
  assert.strictEqual(defaultTime, '12:00', 'Time picker should default to 12:00');

  // Set a specific time
  await timeInput.fill('14:30');

  // Verify the time was set
  const timeValue = await timeInput.inputValue();
  assert.strictEqual(timeValue, '14:30', 'Time picker should accept and display the selected time');

  await context.close();
  await browser.close();
});

test('scheduled payment - recipient address book selection works', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Find recipient buttons (pre-populated address book)
  const recipientButtons = page.locator('button:has-text("Alice Johnson"), button:has-text("Bob Smith")');
  const recipientCount = await recipientButtons.count();
  assert.ok(recipientCount >= 1, 'Address book should have at least one recipient');

  // Select the first recipient
  const firstRecipient = recipientButtons.first();
  await firstRecipient.click();

  // Verify the recipient is selected (button should have different styling)
  const isSelected = await firstRecipient.evaluate((el) => {
    return el.classList.contains('border-violet') || el.classList.contains('bg-violet/5');
  });
  assert.ok(isSelected, 'Selected recipient should have visual indication');

  // Select a different recipient
  if (recipientCount > 1) {
    const secondRecipient = recipientButtons.nth(1);
    await secondRecipient.click();

    // Verify the second recipient is now selected
    const isSecondSelected = await secondRecipient.evaluate((el) => {
      return el.classList.contains('border-violet') || el.classList.contains('bg-violet/5');
    });
    assert.ok(isSecondSelected, 'Second recipient should be selected after clicking');
  }

  await context.close();
  await browser.close();
});

test('scheduled payment - can add new recipient to address book', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Click "Add new recipient" button
  const addRecipientButton = page.locator('button:has-text("Add new recipient")');
  await addRecipientButton.click();

  // Wait for the new recipient form to appear
  await page.waitForSelector('input[placeholder="Recipient name"]', { timeout: 3000 });

  // Fill in new recipient details
  const nameInput = page.locator('input[placeholder="Recipient name"]');
  const addressInput = page.locator('input[placeholder="Stellar address"]');

  await nameInput.fill('Charlie Brown');
  await addressInput.fill('GCTEST123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABC');

  // Click the "Add" button
  const addButton = page.locator('button:has-text("Add")').last();
  await addButton.click();

  // Wait for the form to close
  await page.waitForTimeout(500);

  // Verify the new recipient appears in the list
  const newRecipient = page.locator('button:has-text("Charlie Brown")');
  await newRecipient.waitFor({ state: 'visible', timeout: 3000 });
  
  const isVisible = await newRecipient.isVisible();
  assert.ok(isVisible, 'Newly added recipient should appear in the address book');

  // Verify the new recipient is automatically selected
  const isSelected = await newRecipient.evaluate((el) => {
    return el.classList.contains('border-violet') || el.classList.contains('bg-violet/5');
  });
  assert.ok(isSelected, 'Newly added recipient should be automatically selected');

  await context.close();
  await browser.close();
});

test('scheduled payment - amount entry validation', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Find the amount input
  const amountInput = page.locator('input[type="number"][placeholder="0.00"]');
  await amountInput.waitFor({ state: 'visible' });

  // Test valid amount entry
  await amountInput.fill('100.50');
  const amountValue = await amountInput.inputValue();
  assert.strictEqual(amountValue, '100.50', 'Amount input should accept valid decimal numbers');

  // Test that negative amounts can be entered (validation happens on submit)
  await amountInput.fill('-50');
  const negativeValue = await amountInput.inputValue();
  assert.strictEqual(negativeValue, '-50', 'Amount input should allow negative values to be entered');

  // Test zero amount
  await amountInput.fill('0');
  const zeroValue = await amountInput.inputValue();
  assert.strictEqual(zeroValue, '0', 'Amount input should allow zero to be entered');

  await context.close();
  await browser.close();
});

test('scheduled payment - recurring payment options selection', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Find recurring option buttons
  const oneOffButton = page.locator('button:has-text("One-off")');
  const weeklyButton = page.locator('button:has-text("Weekly")');
  const monthlyButton = page.locator('button:has-text("Monthly")');

  // Verify all options are visible
  await oneOffButton.waitFor({ state: 'visible' });
  await weeklyButton.waitFor({ state: 'visible' });
  await monthlyButton.waitFor({ state: 'visible' });

  // One-off should be selected by default
  const oneOffSelected = await oneOffButton.evaluate((el) => {
    return el.classList.contains('border-violet') || el.classList.contains('text-violet');
  });
  assert.ok(oneOffSelected, 'One-off option should be selected by default');

  // Select weekly
  await weeklyButton.click();
  await page.waitForTimeout(200);

  const weeklySelected = await weeklyButton.evaluate((el) => {
    return el.classList.contains('border-violet') || el.classList.contains('text-violet');
  });
  assert.ok(weeklySelected, 'Weekly option should be selected after clicking');

  // Select monthly
  await monthlyButton.click();
  await page.waitForTimeout(200);

  const monthlySelected = await monthlyButton.evaluate((el) => {
    return el.classList.contains('border-violet') || el.classList.contains('text-violet');
  });
  assert.ok(monthlySelected, 'Monthly option should be selected after clicking');

  await context.close();
  await browser.close();
});

test('scheduled payment - complete flow with confirmation', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Select a recipient
  const firstRecipient = page.locator('button:has-text("Alice Johnson"), button:has-text("Bob Smith")').first();
  await firstRecipient.click();

  // Enter amount
  const amountInput = page.locator('input[type="number"][placeholder="0.00"]');
  await amountInput.fill('250.00');

  // Select date
  const dateInput = page.locator('input[type="date"]');
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 3);
  const dateString = futureDate.toISOString().split('T')[0];
  await dateInput.fill(dateString);

  // Select time
  const timeInput = page.locator('input[type="time"]');
  await timeInput.fill('15:00');

  // Select recurring option (weekly)
  const weeklyButton = page.locator('button:has-text("Weekly")');
  await weeklyButton.click();

  // Click "Schedule Payment" button to submit
  const submitButton = page.locator('button:has-text("Schedule Payment")').last();
  await submitButton.click();

  // Wait for modal to close (indicating successful submission)
  await page.waitForTimeout(1000);

  // Verify modal is closed
  const modalVisible = await page.locator('text=Schedule Payment').isVisible().catch(() => false);
  assert.ok(!modalVisible, 'Modal should close after successful payment scheduling');

  await context.close();
  await browser.close();
});

test('scheduled payment - validation error when required fields are missing', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Try to submit without filling any fields
  const submitButton = page.locator('button:has-text("Schedule Payment")').last();
  await submitButton.click();

  // Wait for error message
  await page.waitForTimeout(500);

  // Check for error message
  const errorMessage = page.locator('text=/Please fill in all required fields/i, text=/required/i').first();
  const errorVisible = await errorMessage.isVisible().catch(() => false);
  assert.ok(errorVisible, 'Error message should appear when required fields are missing');

  // Modal should still be open
  const modalStillVisible = await page.locator('text=Schedule Payment').isVisible();
  assert.ok(modalStillVisible, 'Modal should remain open when validation fails');

  await context.close();
  await browser.close();
});

test('scheduled payment - validation error for invalid amount', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Select a recipient
  const firstRecipient = page.locator('button:has-text("Alice Johnson"), button:has-text("Bob Smith")').first();
  await firstRecipient.click();

  // Enter invalid amount (zero or negative)
  const amountInput = page.locator('input[type="number"][placeholder="0.00"]');
  await amountInput.fill('0');

  // Select date
  const dateInput = page.locator('input[type="date"]');
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 1);
  const dateString = futureDate.toISOString().split('T')[0];
  await dateInput.fill(dateString);

  // Try to submit
  const submitButton = page.locator('button:has-text("Schedule Payment")').last();
  await submitButton.click();

  // Wait for error message
  await page.waitForTimeout(500);

  // Check for error message about amount
  const errorMessage = page.locator('text=/Amount must be greater than 0/i, text=/amount/i').first();
  const errorVisible = await errorMessage.isVisible().catch(() => false);
  assert.ok(errorVisible, 'Error message should appear when amount is invalid');

  await context.close();
  await browser.close();
});

test('scheduled payment - cancel button closes modal without saving', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Fill in some data
  const amountInput = page.locator('input[type="number"][placeholder="0.00"]');
  await amountInput.fill('100.00');

  // Click Cancel button
  const cancelButton = page.locator('button:has-text("Cancel")').first();
  await cancelButton.click();

  // Wait for modal to close
  await page.waitForTimeout(500);

  // Verify modal is closed
  const modalVisible = await page.locator('text=Schedule Payment').isVisible().catch(() => false);
  assert.ok(!modalVisible, 'Modal should close when Cancel button is clicked');

  await context.close();
  await browser.close();
});

test('scheduled payment - new recipient form validation', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Click "Add new recipient" button
  const addRecipientButton = page.locator('button:has-text("Add new recipient")');
  await addRecipientButton.click();

  // Wait for the new recipient form to appear
  await page.waitForSelector('input[placeholder="Recipient name"]', { timeout: 3000 });

  // Try to add without filling fields
  const addButton = page.locator('button:has-text("Add")').last();
  await addButton.click();

  // Wait for error message
  await page.waitForTimeout(500);

  // Check for error message
  const errorMessage = page.locator('text=/Name and address are required/i, text=/required/i').first();
  const errorVisible = await errorMessage.isVisible().catch(() => false);
  assert.ok(errorVisible, 'Error message should appear when recipient fields are empty');

  // Form should still be visible
  const formVisible = await page.locator('input[placeholder="Recipient name"]').isVisible();
  assert.ok(formVisible, 'New recipient form should remain visible when validation fails');

  await context.close();
  await browser.close();
});

test('scheduled payment - cancel new recipient form', async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.createContext();
  const page = await context.newPage();

  // Navigate to scheduled payments page
  await page.goto(`${BASE_URL}/dashboard/scheduled-payments`, { waitUntil: 'networkidle' });

  // Click the "Schedule Payment" button
  const scheduleButton = page.locator('button:has-text("Schedule Payment")').first();
  await scheduleButton.click();

  // Wait for modal to appear
  await page.waitForSelector('text=Schedule Payment', { timeout: 5000 });

  // Click "Add new recipient" button
  const addRecipientButton = page.locator('button:has-text("Add new recipient")');
  await addRecipientButton.click();

  // Wait for the new recipient form to appear
  await page.waitForSelector('input[placeholder="Recipient name"]', { timeout: 3000 });

  // Fill in some data
  const nameInput = page.locator('input[placeholder="Recipient name"]');
  await nameInput.fill('Test User');

  // Click Cancel button in the form
  const cancelFormButton = page.locator('button:has-text("Cancel")').last();
  await cancelFormButton.click();

  // Wait for form to close
  await page.waitForTimeout(500);

  // Verify form is closed
  const formVisible = await page.locator('input[placeholder="Recipient name"]').isVisible().catch(() => false);
  assert.ok(!formVisible, 'New recipient form should close when Cancel is clicked');

  await context.close();
  await browser.close();
});
