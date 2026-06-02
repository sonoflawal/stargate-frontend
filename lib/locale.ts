/**
 * Locale resolution utilities.
 *
 * Parses the HTTP `Accept-Language` header and returns the best-matching
 * locale tag that the application supports, falling back to `'en'` when no
 * match is found.
 */

/** Locales the application explicitly supports. */
export const SUPPORTED_LOCALES = [
  'en',
  'en-US',
  'en-GB',
  'de',
  'de-DE',
  'fr',
  'fr-FR',
  'es',
  'es-ES',
  'ja',
  'ja-JP',
  'pt',
  'pt-BR',
  'zh',
  'zh-CN',
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'en';

/**
 * Parse an `Accept-Language` header value and return the best-matching
 * supported locale, or `DEFAULT_LOCALE` if nothing matches.
 *
 * @example
 *   resolveLocale('de-DE,de;q=0.9,en;q=0.8') // → 'de-DE'
 *   resolveLocale('fr;q=0.5,en-US;q=1.0')     // → 'en-US'
 *   resolveLocale('')                           // → 'en'
 *   resolveLocale(undefined)                    // → 'en'
 */
export function resolveLocale(acceptLanguageHeader: string | null | undefined): SupportedLocale {
  if (!acceptLanguageHeader) return DEFAULT_LOCALE;

  // Parse "tag;q=weight" pairs, defaulting weight to 1.0 when omitted.
  const entries = acceptLanguageHeader
    .split(',')
    .map((part) => {
      const [rawTag, rawQ] = part.trim().split(';');
      const tag = rawTag.trim();
      const q = rawQ ? parseFloat(rawQ.replace(/q\s*=\s*/i, '')) : 1.0;
      return { tag, q: isNaN(q) ? 1.0 : q };
    })
    .sort((a, b) => b.q - a.q); // highest quality first

  for (const { tag } of entries) {
    // Exact match first (case-insensitive).
    const exact = SUPPORTED_LOCALES.find(
      (l) => l.toLowerCase() === tag.toLowerCase()
    );
    if (exact) return exact;

    // Language-only fallback: "de-AT" → try "de".
    const lang = tag.split('-')[0].toLowerCase();
    const langMatch = SUPPORTED_LOCALES.find(
      (l) => l.toLowerCase() === lang
    );
    if (langMatch) return langMatch;
  }

  return DEFAULT_LOCALE;
}
