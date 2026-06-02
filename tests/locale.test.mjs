import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLocale, DEFAULT_LOCALE, SUPPORTED_LOCALES } from '../lib/locale.ts';

// ─── Accept-Language header parsing ──────────────────────────────────────────
// Issue: Assert correct locale is selected from the Accept-Language header
//        and fallback to EN works.

test('resolveLocale - exact matches', async (t) => {
  await t.test('returns en-US for "en-US"', () => {
    assert.equal(resolveLocale('en-US'), 'en-US');
  });

  await t.test('returns de-DE for "de-DE"', () => {
    assert.equal(resolveLocale('de-DE'), 'de-DE');
  });

  await t.test('returns fr-FR for "fr-FR"', () => {
    assert.equal(resolveLocale('fr-FR'), 'fr-FR');
  });

  await t.test('returns ja-JP for "ja-JP"', () => {
    assert.equal(resolveLocale('ja-JP'), 'ja-JP');
  });

  await t.test('returns pt-BR for "pt-BR"', () => {
    assert.equal(resolveLocale('pt-BR'), 'pt-BR');
  });

  await t.test('returns zh-CN for "zh-CN"', () => {
    assert.equal(resolveLocale('zh-CN'), 'zh-CN');
  });
});

test('resolveLocale - case insensitivity', async (t) => {
  await t.test('matches "en-us" (lowercase) to "en-US"', () => {
    assert.equal(resolveLocale('en-us'), 'en-US');
  });

  await t.test('matches "DE-DE" (uppercase) to "de-DE"', () => {
    assert.equal(resolveLocale('DE-DE'), 'de-DE');
  });

  await t.test('matches "FR-fr" (mixed case) to "fr-FR"', () => {
    assert.equal(resolveLocale('FR-fr'), 'fr-FR');
  });
});

test('resolveLocale - quality weight ordering', async (t) => {
  await t.test('picks highest-quality locale from multi-value header', () => {
    // de-DE has q=0.9, en-US has q=1.0 (implicit) → en-US wins
    const result = resolveLocale('de-DE;q=0.9,en-US');
    assert.equal(result, 'en-US');
  });

  await t.test('picks de-DE when it has higher quality than en', () => {
    const result = resolveLocale('de-DE,en;q=0.8');
    assert.equal(result, 'de-DE');
  });

  await t.test('respects explicit q=1.0 ordering', () => {
    const result = resolveLocale('fr-FR;q=1.0,en-US;q=0.5');
    assert.equal(result, 'fr-FR');
  });

  await t.test('handles three-way quality ordering', () => {
    // ja-JP q=0.6, de-DE q=0.8, en-US q=1.0 → en-US
    const result = resolveLocale('ja-JP;q=0.6,de-DE;q=0.8,en-US');
    assert.equal(result, 'en-US');
  });
});

test('resolveLocale - language-only fallback', async (t) => {
  await t.test('falls back from "de-AT" (unsupported region) to "de"', () => {
    const result = resolveLocale('de-AT');
    assert.equal(result, 'de');
  });

  await t.test('falls back from "en-AU" (unsupported region) to "en"', () => {
    const result = resolveLocale('en-AU');
    assert.equal(result, 'en');
  });

  await t.test('falls back from "fr-CA" (unsupported region) to "fr"', () => {
    const result = resolveLocale('fr-CA');
    assert.equal(result, 'fr');
  });

  await t.test('falls back from "es-MX" (unsupported region) to "es"', () => {
    const result = resolveLocale('es-MX');
    assert.equal(result, 'es');
  });
});

test('resolveLocale - EN fallback for missing/empty/unsupported values', async (t) => {
  await t.test('returns DEFAULT_LOCALE for empty string', () => {
    assert.equal(resolveLocale(''), DEFAULT_LOCALE);
  });

  await t.test('returns DEFAULT_LOCALE for null', () => {
    assert.equal(resolveLocale(null), DEFAULT_LOCALE);
  });

  await t.test('returns DEFAULT_LOCALE for undefined', () => {
    assert.equal(resolveLocale(undefined), DEFAULT_LOCALE);
  });

  await t.test('returns DEFAULT_LOCALE for completely unsupported language', () => {
    // "xx" is not a real language code
    assert.equal(resolveLocale('xx-XX'), DEFAULT_LOCALE);
  });

  await t.test('returns DEFAULT_LOCALE for wildcard "*"', () => {
    assert.equal(resolveLocale('*'), DEFAULT_LOCALE);
  });

  await t.test('DEFAULT_LOCALE is "en"', () => {
    assert.equal(DEFAULT_LOCALE, 'en');
  });
});

test('resolveLocale - complex real-world Accept-Language headers', async (t) => {
  await t.test('Chrome-style header: "en-US,en;q=0.9"', () => {
    assert.equal(resolveLocale('en-US,en;q=0.9'), 'en-US');
  });

  await t.test('Firefox-style header: "de,en-US;q=0.7,en;q=0.3"', () => {
    assert.equal(resolveLocale('de,en-US;q=0.7,en;q=0.3'), 'de');
  });

  await t.test('Safari-style header: "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7"', () => {
    assert.equal(resolveLocale('fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7'), 'fr-FR');
  });

  await t.test('header with spaces around commas', () => {
    assert.equal(resolveLocale('ja-JP , en-US ; q=0.8'), 'ja-JP');
  });

  await t.test('unsupported first choice falls through to supported second', () => {
    // "xx" unsupported, "de-DE" supported
    assert.equal(resolveLocale('xx;q=1.0,de-DE;q=0.9'), 'de-DE');
  });
});

test('resolveLocale - SUPPORTED_LOCALES integrity', async (t) => {
  await t.test('SUPPORTED_LOCALES is a non-empty array', () => {
    assert.ok(Array.isArray(SUPPORTED_LOCALES));
    assert.ok(SUPPORTED_LOCALES.length > 0);
  });

  await t.test('DEFAULT_LOCALE is in SUPPORTED_LOCALES', () => {
    assert.ok(SUPPORTED_LOCALES.includes(DEFAULT_LOCALE));
  });

  await t.test('all entries in SUPPORTED_LOCALES are non-empty strings', () => {
    SUPPORTED_LOCALES.forEach((locale) => {
      assert.equal(typeof locale, 'string');
      assert.ok(locale.length > 0, `Locale "${locale}" should be non-empty`);
    });
  });
});
