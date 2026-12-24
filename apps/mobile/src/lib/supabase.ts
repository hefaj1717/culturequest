// Supabase uses URL setters (protocol, pathname, hostname) that React Native's URL lacks.
import 'react-native-url-polyfill/auto';

import type { Database } from '@culturequest/db-types';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { withTimeout } from './fetchWithTimeout';
import { largeSecureStore } from './secureStorage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** False in a fresh checkout without `.env`; the app then offers only the dev bypass. */
export const isSupabaseConfigured = url.length > 0 && anonKey.length > 0;

/** Storage key of the encrypted session (AsyncStorage) and its AES key (SecureStore). */
export const AUTH_STORAGE_KEY = 'cq.auth';

let client: SupabaseClient<Database> | null = null;

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env');
    this.name = 'SupabaseNotConfiguredError';
  }
}

/**
 * The one Supabase client. Only `features/*\/api.ts` may call it – screens go through hooks.
 * Created lazily so the app (and tests) can start without Supabase configured.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!isSupabaseConfigured) throw new SupabaseNotConfiguredError();
  if (client === null) {
    client = createClient<Database>(url, anonKey, {
      auth: {
        storage: largeSecureStore,
        storageKey: AUTH_STORAGE_KEY,
        autoRefreshToken: true,
        persistSession: true,
        // No web-style redirects into the app; OAuth returns through expo-web-browser.
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
      // Every request (auth, REST, RPC, functions) gives up after REQUEST_TIMEOUT_MS.
      global: { fetch: withTimeout((...args) => fetch(...args)) },
    });
    watchAppState(client);
  }
  return client;
}

/** Refresh tokens only while the app is in the foreground (recommended for React Native). */
function watchAppState(supabase: SupabaseClient<Database>): void {
  if (Platform.OS === 'web') return;
  // The listener fires only on changes, so start the ticker for the app that is already open.
  if (AppState.currentState === 'active') void supabase.auth.startAutoRefresh();
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
