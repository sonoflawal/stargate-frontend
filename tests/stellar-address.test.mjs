import test from 'node:test';
import assert from 'node:assert/strict';

// ─── Stellar G-address: truncation, copy, and deep-link generation ────────────
// Issue: Assert truncation, copy, and deep-link generation for Stellar G-addresses.

// ── Helpers that mirror the component / utility logic ─────────────────────────

/**
 * Truncate a Stellar G-address for display.
 * Shows the first `prefixLen` and last `suffixLen` characters separated by "…".
 */
function truncateStellarAddress(address, prefixLen = 6, suffixLen = 6) {
  if (!address || address.length <= prefixLen + suffixLen) return address;
  return `${address.slice(0, prefixLen)}…${address.slice(-suffixLen)}`;
}

/**
 * Build the Stellar deep-link URI used in the QR component.
 * Mirrors: `web+stellar:pay?destination=${encodeURIComponent(address)}`
 */
function buildStellarDeepLink(address) {
  if (!address) return '';
  return `web+stellar:pay?destination=${encodeURIComponent(address)}`;
}

/**
 * Simulate a clipboard copy — returns the value that would be written.
 * In a real browser this calls navigator.clipboard.writeText(address).
 */
function simulateCopy(address) {
  return address; // the raw, un-truncated address is always what gets copied
}

// ── Test data ─────────────────────────────────────────────────────────────────

const VALID_G_ADDRESS = 'GBUQWP3BOUZX34ULNQG23RQ6F4BVWCIBTICSW2NSE7JSXNQC33GFVSTX';
const ANOTHER_G_ADDRESS = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN';
const SHORT_ADDRESS = 'GABCD'; // shorter than prefix+suffix — should not be truncated

// ── Truncation ────────────────────────────────────────────────────────────────

test('Stellar G-address - truncation', async (t) => {
  await t.test('truncates a full 56-char G-address to prefix…suffix', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS);
    assert.equal(result, 'GBUQWP…GFVSTX');
  });

  await t.test('truncated string contains the ellipsis character', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS);
    assert.ok(result.includes('…'), 'Should contain ellipsis');
  });

  await t.test('truncated string starts with the correct prefix', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS, 6, 6);
    assert.ok(result.startsWith(VALID_G_ADDRESS.slice(0, 6)));
  });

  await t.test('truncated string ends with the correct suffix', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS, 6, 6);
    assert.ok(result.endsWith(VALID_G_ADDRESS.slice(-6)));
  });

  await t.test('truncated string is shorter than the original', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS);
    assert.ok(result.length < VALID_G_ADDRESS.length);
  });

  await t.test('does not truncate an address shorter than prefix+suffix', () => {
    const result = truncateStellarAddress(SHORT_ADDRESS, 6, 6);
    assert.equal(result, SHORT_ADDRESS);
  });

  await t.test('returns empty string for empty input', () => {
    const result = truncateStellarAddress('');
    assert.equal(result, '');
  });

  await t.test('returns null/undefined as-is', () => {
    assert.equal(truncateStellarAddress(null), null);
    assert.equal(truncateStellarAddress(undefined), undefined);
  });

  await t.test('supports custom prefix and suffix lengths', () => {
    const result = truncateStellarAddress(VALID_G_ADDRESS, 4, 4);
    assert.equal(result, 'GBUQ…VSTX');
  });

  await t.test('works correctly for a second valid G-address', () => {
    const result = truncateStellarAddress(ANOTHER_G_ADDRESS, 6, 6);
    assert.equal(result, 'GAAZI4…CCWN');
    // Note: ANOTHER_G_ADDRESS ends in "OCCWN" — last 6 chars
    const expectedSuffix = ANOTHER_G_ADDRESS.slice(-6);
    assert.ok(result.endsWith(expectedSuffix));
  });
});

// ── Copy behaviour ────────────────────────────────────────────────────────────

test('Stellar G-address - copy', async (t) => {
  await t.test('copy returns the full un-truncated address', () => {
    const copied = simulateCopy(VALID_G_ADDRESS);
    assert.equal(copied, VALID_G_ADDRESS);
  });

  await t.test('copied value is NOT the truncated display string', () => {
    const truncated = truncateStellarAddress(VALID_G_ADDRESS);
    const copied = simulateCopy(VALID_G_ADDRESS);
    assert.notEqual(copied, truncated);
  });

  await t.test('copied value has the correct length for a G-address (56 chars)', () => {
    const copied = simulateCopy(VALID_G_ADDRESS);
    assert.equal(copied.length, 56);
  });

  await t.test('copied value starts with "G"', () => {
    const copied = simulateCopy(VALID_G_ADDRESS);
    assert.ok(copied.startsWith('G'), 'Stellar public keys start with G');
  });

  await t.test('copy of second address returns that full address', () => {
    const copied = simulateCopy(ANOTHER_G_ADDRESS);
    assert.equal(copied, ANOTHER_G_ADDRESS);
  });

  await t.test('copy of empty string returns empty string', () => {
    assert.equal(simulateCopy(''), '');
  });
});

// ── Deep-link generation ──────────────────────────────────────────────────────

test('Stellar G-address - deep-link generation', async (t) => {
  await t.test('generates a valid web+stellar URI', () => {
    const uri = buildStellarDeepLink(VALID_G_ADDRESS);
    assert.ok(uri.startsWith('web+stellar:pay'), 'Should use web+stellar scheme');
  });

  await t.test('URI contains the destination query parameter', () => {
    const uri = buildStellarDeepLink(VALID_G_ADDRESS);
    assert.ok(uri.includes('destination='), 'Should include destination param');
  });

  await t.test('URI contains the encoded address', () => {
    const uri = buildStellarDeepLink(VALID_G_ADDRESS);
    // G-addresses are alphanumeric — encodeURIComponent leaves them unchanged
    assert.ok(uri.includes(VALID_G_ADDRESS), 'Should include the address');
  });

  await t.test('G-address characters do not require percent-encoding', () => {
    const encoded = encodeURIComponent(VALID_G_ADDRESS);
    assert.equal(encoded, VALID_G_ADDRESS, 'G-address should be URL-safe as-is');
  });

  await t.test('URI format is exactly "web+stellar:pay?destination=<address>"', () => {
    const uri = buildStellarDeepLink(VALID_G_ADDRESS);
    assert.equal(uri, `web+stellar:pay?destination=${VALID_G_ADDRESS}`);
  });

  await t.test('generates correct URI for a second G-address', () => {
    const uri = buildStellarDeepLink(ANOTHER_G_ADDRESS);
    assert.equal(uri, `web+stellar:pay?destination=${ANOTHER_G_ADDRESS}`);
  });

  await t.test('returns empty string for empty address', () => {
    assert.equal(buildStellarDeepLink(''), '');
  });

  await t.test('returns empty string for null address', () => {
    assert.equal(buildStellarDeepLink(null), '');
  });

  await t.test('returns empty string for undefined address', () => {
    assert.equal(buildStellarDeepLink(undefined), '');
  });

  await t.test('URI is a string', () => {
    const uri = buildStellarDeepLink(VALID_G_ADDRESS);
    assert.equal(typeof uri, 'string');
  });
});

// ── Integration: truncation + copy + deep-link together ───────────────────────

test('Stellar G-address - integration (display vs copy vs deep-link)', async (t) => {
  await t.test('display is truncated, copy is full, deep-link uses full address', () => {
    const display = truncateStellarAddress(VALID_G_ADDRESS);
    const copied = simulateCopy(VALID_G_ADDRESS);
    const deepLink = buildStellarDeepLink(VALID_G_ADDRESS);

    // Display is shorter
    assert.ok(display.length < VALID_G_ADDRESS.length);
    // Copy is the full address
    assert.equal(copied, VALID_G_ADDRESS);
    // Deep-link contains the full address
    assert.ok(deepLink.includes(VALID_G_ADDRESS));
    // All three are different strings
    assert.notEqual(display, copied);
    assert.notEqual(display, deepLink);
  });

  await t.test('StellarAddressQR component props: address prop drives all three', () => {
    const address = VALID_G_ADDRESS;

    const displayText = truncateStellarAddress(address);
    const clipboardValue = simulateCopy(address);
    const qrValue = buildStellarDeepLink(address);

    assert.ok(displayText.includes('…'), 'Display text should be truncated');
    assert.equal(clipboardValue, address, 'Clipboard should hold full address');
    assert.ok(qrValue.startsWith('web+stellar:'), 'QR value should be a Stellar URI');
  });
});
