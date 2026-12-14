import en from './locales/en.json';
import pl from './locales/pl.json';

export const defaultLanguage = 'pl';
export const supportedLanguages = ['pl', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];

export const defaultNamespace = 'translation';

/** Polish is the source of truth for key shape; English must match it (see i18n.test.ts). */
export type TranslationResource = typeof pl;

export const resources = {
  pl: { [defaultNamespace]: pl },
  en: { [defaultNamespace]: en },
} as const satisfies Record<Language, { translation: unknown }>;

export function isSupportedLanguage(code: string | null | undefined): code is Language {
  return supportedLanguages.some((language) => language === code);
}

export {
  installPluralRules,
  pluralCategory,
  SimplePluralRules,
  type PluralCategory,
} from './plural';
