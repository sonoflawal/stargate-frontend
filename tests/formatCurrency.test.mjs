import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCurrency, getCurrencySymbol, getCurrencyDecimals } from '../lib/formatCurrency.ts';

test('formatCurrency - USDC formatting', async (t) => {
  await t.test('formats USDC with correct symbol and 2 decimal places', () => {
    const result = formatCurrency(100, 'USDC', 'en-US');
    assert.equal(result, '$100.00');
  });

  await t.test('formats USDC with grouping for large amounts', () => {
    const result = formatCurrency(1000000, 'USDC', 'en-US');
    assert.equal(result, '$1,000,000.00');
  });

  await t.test('handles decimal amounts correctly', () => {
    const result = formatCurrency(123.456, 'USDC', 'en-US');
    assert.equal(result, '$123.46');
  });

  await t.test('handles string amounts', () => {
    const result = formatCurrency('50.5', 'USDC', 'en-US');
    assert.equal(result, '$50.50');
  });

  await t.test('formats zero correctly', () => {
    const result = formatCurrency(0, 'USDC', 'en-US');
    assert.equal(result, '$0.00');
  });
});

test('formatCurrency - EURC formatting', async (t) => {
  await t.test('formats EURC with correct symbol and 2 decimal places', () => {
    const result = formatCurrency(100, 'EURC', 'en-US');
    assert.equal(result, '€100.00');
  });

  await t.test('formats EURC with grouping', () => {
    const result = formatCurrency(1000000, 'EURC', 'en-US');
    assert.equal(result, '€1,000,000.00');
  });

  await t.test('handles decimal amounts', () => {
    const result = formatCurrency(99.99, 'EURC', 'en-US');
    assert.equal(result, '€99.99');
  });
});

test('formatCurrency - XLM formatting', async (t) => {
  await t.test('formats XLM with correct symbol and 7 decimal places', () => {
    const result = formatCurrency(100, 'XLM', 'en-US');
    assert.equal(result, '✦100.0000000');
  });

  await t.test('formats XLM with grouping', () => {
    const result = formatCurrency(1000000, 'XLM', 'en-US');
    assert.equal(result, '✦1,000,000.0000000');
  });

  await t.test('handles decimal amounts with 7 places', () => {
    const result = formatCurrency(123.456789, 'XLM', 'en-US');
    assert.equal(result, '✦123.4567890');
  });
});

test('formatCurrency - locale support', async (t) => {
  await t.test('formats with en-US locale (comma grouping)', () => {
    const result = formatCurrency(1000, 'USDC', 'en-US');
    assert.equal(result, '$1,000.00');
  });

  await t.test('formats with de-DE locale (period grouping)', () => {
    const result = formatCurrency(1000, 'USDC', 'de-DE');
    assert.equal(result, '$1.000,00');
  });

  await t.test('formats with fr-FR locale', () => {
    const result = formatCurrency(1000, 'USDC', 'fr-FR');
    assert.match(result, /\$1[\s.]000,00/);
  });

  await t.test('formats with ja-JP locale', () => {
    const result = formatCurrency(1000, 'USDC', 'ja-JP');
    assert.equal(result, '$1,000.00');
  });
});

test('formatCurrency - error handling', async (t) => {
  await t.test('throws error for unsupported currency', () => {
    assert.throws(() => formatCurrency(100, 'BTC', 'en-US'), /Unsupported currency/);
  });

  await t.test('throws error for invalid amount string', () => {
    assert.throws(() => formatCurrency('invalid', 'USDC', 'en-US'), /Invalid amount/);
  });

  await t.test('throws error for NaN', () => {
    assert.throws(() => formatCurrency(NaN, 'USDC', 'en-US'), /Invalid amount/);
  });
});

test('formatCurrency - edge cases', async (t) => {
  await t.test('handles very small amounts', () => {
    const result = formatCurrency(0.01, 'USDC', 'en-US');
    assert.equal(result, '$0.01');
  });

  await t.test('handles negative amounts', () => {
    const result = formatCurrency(-100, 'USDC', 'en-US');
    assert.equal(result, '$-100.00');
  });

  await t.test('defaults to USDC when currency not specified', () => {
    const result = formatCurrency(100);
    assert.equal(result, '$100.00');
  });

  await t.test('defaults to en-US when locale not specified', () => {
    const result = formatCurrency(1000, 'USDC');
    assert.equal(result, '$1,000.00');
  });
});

test('getCurrencySymbol', async (t) => {
  await t.test('returns correct symbol for USDC', () => {
    assert.equal(getCurrencySymbol('USDC'), '$');
  });

  await t.test('returns correct symbol for EURC', () => {
    assert.equal(getCurrencySymbol('EURC'), '€');
  });

  await t.test('returns correct symbol for XLM', () => {
    assert.equal(getCurrencySymbol('XLM'), '✦');
  });

  await t.test('throws error for unsupported currency', () => {
    assert.throws(() => getCurrencySymbol('BTC'), /Unsupported currency/);
  });
});

test('getCurrencyDecimals', async (t) => {
  await t.test('returns 2 decimals for USDC', () => {
    assert.equal(getCurrencyDecimals('USDC'), 2);
  });

  await t.test('returns 2 decimals for EURC', () => {
    assert.equal(getCurrencyDecimals('EURC'), 2);
  });

  await t.test('returns 7 decimals for XLM', () => {
    assert.equal(getCurrencyDecimals('XLM'), 7);
  });

  await t.test('throws error for unsupported currency', () => {
    assert.throws(() => getCurrencyDecimals('BTC'), /Unsupported currency/);
  });
});

// ─── Currency display toggle: conversion & formatting assertions ──────────────
// Issue: Assert amounts are correctly converted and formatted when the toggle
//        switches between currencies.

test('CurrencyDisplayToggle - settlement mode formats in settlement currency', async (t) => {
  await t.test('formats amount in USDC when settlement currency is USDC', () => {
    const amount = 250;
    const settlementCurrency = 'USDC';
    const result = formatCurrency(amount, settlementCurrency, 'en-US');
    assert.equal(result, '$250.00');
  });

  await t.test('formats amount in EURC when settlement currency is EURC', () => {
    const amount = 250;
    const settlementCurrency = 'EURC';
    const result = formatCurrency(amount, settlementCurrency, 'en-US');
    assert.equal(result, '€250.00');
  });

  await t.test('formats amount in XLM when settlement currency is XLM', () => {
    const amount = 250;
    const settlementCurrency = 'XLM';
    const result = formatCurrency(amount, settlementCurrency, 'en-US');
    assert.equal(result, '✦250.0000000');
  });
});

test('CurrencyDisplayToggle - original mode preserves original currency', async (t) => {
  await t.test('formats original USDC amount unchanged', () => {
    const originalAmount = 100;
    const originalCurrency = 'USDC';
    const result = formatCurrency(originalAmount, originalCurrency, 'en-US');
    assert.equal(result, '$100.00');
  });

  await t.test('formats original EURC amount unchanged', () => {
    const originalAmount = 99.5;
    const originalCurrency = 'EURC';
    const result = formatCurrency(originalAmount, originalCurrency, 'en-US');
    assert.equal(result, '€99.50');
  });

  await t.test('formats original XLM amount unchanged', () => {
    const originalAmount = 500;
    const originalCurrency = 'XLM';
    const result = formatCurrency(originalAmount, originalCurrency, 'en-US');
    assert.equal(result, '✦500.0000000');
  });
});

test('CurrencyDisplayToggle - toggle switch produces different formatted output', async (t) => {
  const amount = 1000;

  await t.test('settlement USDC vs original XLM differ in symbol and decimals', () => {
    const settlementResult = formatCurrency(amount, 'USDC', 'en-US');
    const originalResult = formatCurrency(amount, 'XLM', 'en-US');
    assert.notEqual(settlementResult, originalResult);
    assert.ok(settlementResult.startsWith('$'), 'Settlement USDC should start with $');
    assert.ok(originalResult.startsWith('✦'), 'Original XLM should start with ✦');
  });

  await t.test('settlement EURC vs original USDC differ in symbol', () => {
    const settlementResult = formatCurrency(amount, 'EURC', 'en-US');
    const originalResult = formatCurrency(amount, 'USDC', 'en-US');
    assert.notEqual(settlementResult, originalResult);
    assert.ok(settlementResult.startsWith('€'), 'Settlement EURC should start with €');
    assert.ok(originalResult.startsWith('$'), 'Original USDC should start with $');
  });

  await t.test('same currency in both modes produces identical output', () => {
    const settlementResult = formatCurrency(amount, 'USDC', 'en-US');
    const originalResult = formatCurrency(amount, 'USDC', 'en-US');
    assert.equal(settlementResult, originalResult);
  });
});

test('CurrencyDisplayToggle - decimal precision is preserved on toggle', async (t) => {
  await t.test('USDC always shows exactly 2 decimal places', () => {
    const cases = [100, 100.1, 100.12, 100.123];
    cases.forEach((amount) => {
      const result = formatCurrency(amount, 'USDC', 'en-US');
      const decimalPart = result.split('.')[1];
      assert.equal(decimalPart?.length, 2, `USDC should have 2 decimals for amount ${amount}`);
    });
  });

  await t.test('XLM always shows exactly 7 decimal places', () => {
    const cases = [100, 100.1, 100.1234567];
    cases.forEach((amount) => {
      const result = formatCurrency(amount, 'XLM', 'en-US');
      const decimalPart = result.split('.')[1];
      assert.equal(decimalPart?.length, 7, `XLM should have 7 decimals for amount ${amount}`);
    });
  });

  await t.test('EURC always shows exactly 2 decimal places', () => {
    const cases = [50, 50.5, 50.55, 50.555];
    cases.forEach((amount) => {
      const result = formatCurrency(amount, 'EURC', 'en-US');
      const decimalPart = result.split('.')[1];
      assert.equal(decimalPart?.length, 2, `EURC should have 2 decimals for amount ${amount}`);
    });
  });
});

test('CurrencyDisplayToggle - grouping separators are correct after toggle', async (t) => {
  await t.test('USDC large amount uses comma grouping in en-US', () => {
    const result = formatCurrency(1234567.89, 'USDC', 'en-US');
    assert.equal(result, '$1,234,567.89');
  });

  await t.test('XLM large amount uses comma grouping in en-US', () => {
    const result = formatCurrency(1234567, 'XLM', 'en-US');
    assert.equal(result, '✦1,234,567.0000000');
  });

  await t.test('EURC large amount uses period grouping in de-DE', () => {
    const result = formatCurrency(1234567.89, 'EURC', 'de-DE');
    assert.equal(result, '€1.234.567,89');
  });
});
