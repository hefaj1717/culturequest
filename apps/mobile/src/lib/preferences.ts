import { isSupportedLanguage, type Language } from '@culturequest/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { useThemePreference, type ThemePreference } from '@/theme';

import i18n, { detectLanguage } from './i18n';

/**
 * Language and theme belong to the phone, not to the account: they survive sign-out (this key
 * is not touched by clearUserData) and are read before the splash screen hides, so the app
 * never flashes in the wrong theme or language.
 */
export const PREFERENCES_KEY = 'cq.device-preferences.v1';

export interface DevicePreferences {
  theme: ThemePreference;
  /** `null`: follow the phone's language. */
  language: Language | null;
}

const DEFAULTS: DevicePreferences = { theme: 'system', language: null };
const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export function parsePreferences(raw: string | null): DevicePreferences {
  if (!raw) return DEFAULTS;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof DevicePreferences, unknown>>;
    const theme = THEMES.find((candidate) => candidate === value.theme) ?? DEFAULTS.theme;
    const language =
      typeof value.language === 'string' && isSupportedLanguage(value.language)
        ? value.language
        : null;
    return { theme, language };
  } catch {
    return DEFAULTS;
  }
}

interface PreferencesState extends DevicePreferences {
  ready: boolean;
}

export const usePreferences = create<PreferencesState>(() => ({ ...DEFAULTS, ready: false }));

function apply(preferences: DevicePreferences) {
  useThemePreference.setState({ preference: preferences.theme });
  const language = preferences.language ?? detectLanguage();
  if (i18n.language !== language) void i18n.changeLanguage(language);
}

let hydrating: Promise<void> | null = null;

/** Reads the saved preferences once at start-up. A broken store means the defaults. */
export function hydratePreferences(): Promise<void> {
  hydrating ??= AsyncStorage.getItem(PREFERENCES_KEY)
    .catch(() => null)
    .then((raw) => {
      const preferences = parsePreferences(raw);
      apply(preferences);
      usePreferences.setState({ ...preferences, ready: true });
    });
  return hydrating;
}

async function save(change: Partial<DevicePreferences>) {
  const { theme, language } = { ...usePreferences.getState(), ...change };
  usePreferences.setState({ theme, language });
  apply({ theme, language });
  try {
    await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify({ theme, language }));
  } catch {
    // Not saved: the choice still holds until the app restarts.
  }
}

export function setThemePreference(theme: ThemePreference): Promise<void> {
  return save({ theme });
}

export function setLanguagePreference(language: Language | null): Promise<void> {
  return save({ language });
}

/** Test helper: forget what was read, so the next hydrate reads the store again. */
export function resetPreferencesForTests() {
  hydrating = null;
  usePreferences.setState({ ...DEFAULTS, ready: false });
  useThemePreference.setState({ preference: 'system' });
}
