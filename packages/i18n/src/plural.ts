/**
 * Cardinal plural rules for the languages we ship (CLDR), for engines without Intl.PluralRules.
 * Hermes in Expo Go has none, and i18next then falls back to "one/other" – which turns
 * "35 żetonów" into "35 żetonu". `installPluralRules()` fills that gap before i18next starts.
 */

export type PluralCategory = 'one' | 'few' | 'many' | 'other';

const CATEGORIES: Record<'pl' | 'en', PluralCategory[]> = {
  pl: ['one', 'few', 'many', 'other'],
  en: ['one', 'other'],
};

function baseLanguage(locale: string): 'pl' | 'en' {
  return locale.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

/** CLDR cardinal category of `count` in `locale` (Polish or English; other locales use English). */
export function pluralCategory(locale: string, count: number): PluralCategory {
  const n = Math.abs(count);
  // CLDR "v = 0": no visible fraction digits. Fractions are always "other" in both languages.
  if (!Number.isInteger(n)) return 'other';
  if (baseLanguage(locale) === 'en') return n === 1 ? 'one' : 'other';

  if (n === 1) return 'one';
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return 'few';
  return 'many';
}

/** Minimal stand-in for Intl.PluralRules: cardinal only, `pl` and `en`. */
export class SimplePluralRules {
  private readonly language: 'pl' | 'en';

  constructor(locales?: string | string[], options?: { type?: 'cardinal' | 'ordinal' }) {
    if (options?.type === 'ordinal') throw new RangeError('Ordinal plural rules are not supported');
    const first = Array.isArray(locales) ? locales[0] : locales;
    this.language = baseLanguage(first ?? 'en');
  }

  select(count: number): PluralCategory {
    return pluralCategory(this.language, count);
  }

  resolvedOptions() {
    return {
      locale: this.language,
      type: 'cardinal' as const,
      pluralCategories: [...CATEGORIES[this.language]],
    };
  }
}

function hasPolishPlurals(): boolean {
  try {
    return new Intl.PluralRules('pl').select(5) === 'many';
  } catch {
    return false;
  }
}

/**
 * Installs `SimplePluralRules` as `Intl.PluralRules` when the engine has none or lacks Polish.
 * Call before i18next is initialised. Returns whether it installed anything.
 */
export function installPluralRules(): boolean {
  if (typeof Intl !== 'undefined' && hasPolishPlurals()) return false;
  const intl = (globalThis as { Intl?: object }).Intl ?? {};
  Object.defineProperty(intl, 'PluralRules', {
    value: SimplePluralRules,
    configurable: true,
    writable: true,
  });
  (globalThis as { Intl?: object }).Intl = intl;
  return true;
}
