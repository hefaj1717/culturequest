import AsyncStorage from '@react-native-async-storage/async-storage';

import { useThemePreference } from '@/theme';

import i18n, { detectLanguage } from './i18n';
import {
  hydratePreferences,
  parsePreferences,
  PREFERENCES_KEY,
  resetPreferencesForTests,
  setLanguagePreference,
  setThemePreference,
  usePreferences,
} from './preferences';
import { clearUserData } from './queryClient';

beforeEach(async () => {
  await AsyncStorage.clear();
  resetPreferencesForTests();
  await i18n.changeLanguage('pl');
});

describe('parsePreferences', () => {
  it('falls back to the defaults on nothing, junk or unknown values', () => {
    const defaults = { theme: 'system', language: null };
    expect(parsePreferences(null)).toEqual(defaults);
    expect(parsePreferences('{not json')).toEqual(defaults);
    expect(parsePreferences('{"theme":"neon","language":"de"}')).toEqual(defaults);
    expect(parsePreferences('{"theme":"dark","language":"en"}')).toEqual({
      theme: 'dark',
      language: 'en',
    });
  });
});

describe('device preferences', () => {
  it('are read before the app shows anything: theme and language applied, then ready', async () => {
    await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify({ theme: 'dark', language: 'en' }));
    expect(usePreferences.getState().ready).toBe(false);
    await hydratePreferences();
    expect(usePreferences.getState()).toMatchObject({ ready: true, theme: 'dark', language: 'en' });
    expect(useThemePreference.getState().preference).toBe('dark');
    expect(i18n.language).toBe('en');
  });

  it('a choice is saved and applied at once', async () => {
    await hydratePreferences();
    await setThemePreference('light');
    await setLanguagePreference('en');
    expect(useThemePreference.getState().preference).toBe('light');
    expect(i18n.language).toBe('en');
    expect(JSON.parse((await AsyncStorage.getItem(PREFERENCES_KEY)) ?? '{}')).toEqual({
      theme: 'light',
      language: 'en',
    });
  });

  it('survive sign-out (clearUserData leaves them alone)', async () => {
    await hydratePreferences();
    await setThemePreference('dark');
    await setLanguagePreference('en');
    await clearUserData();

    resetPreferencesForTests();
    await hydratePreferences();
    expect(usePreferences.getState()).toMatchObject({ theme: 'dark', language: 'en' });
  });

  it('"Jak w telefonie" goes back to the phone language', async () => {
    await hydratePreferences();
    const other = detectLanguage() === 'pl' ? 'en' : 'pl';
    await setLanguagePreference(other);
    await setLanguagePreference(null);
    expect(usePreferences.getState().language).toBeNull();
    expect(i18n.language).toBe(detectLanguage());
  });
});
