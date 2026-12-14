import {
  defaultLanguage,
  defaultNamespace,
  installPluralRules,
  isSupportedLanguage,
  resources,
  type Language,
} from '@culturequest/i18n';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/** Device language when we support it, otherwise Polish. */
export function detectLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return isSupportedLanguage(code) ? code : defaultLanguage;
}

// Hermes (Expo Go) has no Intl.PluralRules; without it "35 żetonów" becomes "35 żetonu".
installPluralRules();

void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: defaultLanguage,
  defaultNS: defaultNamespace,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});

export default i18n;
