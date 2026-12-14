/**
 * Sign-in options switched by public env flags (they hold no secrets).
 * EXPO_PUBLIC_AUTH_APPLE / EXPO_PUBLIC_AUTH_GOOGLE = "true" once the provider is set up in
 * Supabase (docs/PLAN.md, stage 3). EXPO_PUBLIC_TURNSTILE_SITE_KEY is public by design.
 */

export interface SocialFlags {
  apple: boolean;
  google: boolean;
}

export type Os = 'ios' | 'android' | 'web' | 'windows' | 'macos';

/**
 * Apple sign-in is native and exists only on iOS. App Store rule 4.8: an iOS app that offers
 * Google must offer Apple too, so Google stays hidden on iOS until Apple is on.
 */
export function visibleSocialProviders(flags: SocialFlags, os: Os): SocialFlags {
  const apple = flags.apple && os === 'ios';
  const google = flags.google && (os !== 'ios' || apple);
  return { apple, google };
}

export function readSocialFlags(): SocialFlags {
  return {
    apple: process.env.EXPO_PUBLIC_AUTH_APPLE === 'true',
    google: process.env.EXPO_PUBLIC_AUTH_GOOGLE === 'true',
  };
}

/** Cloudflare's test key: always passes, works on any domain. Development only. */
export const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';

export function turnstileSiteKey(): string | null {
  const key = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  if (key.length > 0) return key;
  return __DEV__ ? TURNSTILE_TEST_SITE_KEY : null;
}

/**
 * Page origin of the captcha WebView. A production site key must list this hostname in the
 * Cloudflare dashboard.
 */
export const CAPTCHA_ORIGIN = 'https://culturequest.pl';
