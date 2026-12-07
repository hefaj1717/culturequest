import { useColorScheme } from 'react-native';

import { useThemePreference } from './themePreference';
import { themes, type ColorScheme, type Theme } from './tokens';

/** Resolved colour scheme: follows the system unless the preference forces one. */
export function useColorSchemeName(): ColorScheme {
  const system = useColorScheme();
  const preference = useThemePreference((state) => state.preference);
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function useTheme(): Theme {
  return themes[useColorSchemeName()];
}
