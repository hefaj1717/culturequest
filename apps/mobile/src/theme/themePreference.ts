import { create } from 'zustand';

import type { ColorScheme } from './tokens';

export type ThemePreference = 'system' | ColorScheme;

interface ThemePreferenceState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

/** UI-only state. Used by the dev screen now; a user-facing setting can reuse it later. */
export const useThemePreference = create<ThemePreferenceState>((set) => ({
  preference: 'system',
  setPreference: (preference) => set({ preference }),
}));
