import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { largeSecureStore } from '@/lib/secureStorage';
import { AUTH_STORAGE_KEY, getSupabase, isSupabaseConfigured } from '@/lib/supabase';

import { AuthFlowError, toAuthFlowError } from './errors';
import type { AuthUser } from './types';

export function toAuthUser(user: Pick<User, 'id' | 'email' | 'email_confirmed_at'>): AuthUser {
  return {
    id: user.id,
    email: user.email ?? null,
    emailConfirmedAt: user.email_confirmed_at ?? null,
  };
}

/** Reads the session saved on the phone (refreshing it if it expired). */
export async function fetchSessionUser(): Promise<AuthUser | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  return data.session ? toAuthUser(data.session.user) : null;
}

export function subscribeToAuthChanges(
  onChange: (user: AuthUser | null, event: AuthChangeEvent) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined;
  const { data } = getSupabase().auth.onAuthStateChange(
    (event: AuthChangeEvent, session: Session | null) => {
      onChange(session ? toAuthUser(session.user) : null, event);
    },
  );
  return () => data.subscription.unsubscribe();
}

/**
 * Revokes the refresh token on the server. Offline (or with a dead token) Supabase refuses the
 * global sign-out and keeps the session, so we fall back to forgetting it on the phone.
 */
export async function signOutOnServer(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const auth = getSupabase().auth;
  const global = await auth.signOut({ scope: 'global' }).catch((error: unknown) => ({ error }));
  if (global.error) await auth.signOut({ scope: 'local' });
}

/** Ends the session on this phone only (the account is gone, so there is no server session). */
export async function signOutOnPhone(): Promise<void> {
  if (!isSupabaseConfigured) return;
  await getSupabase()
    .auth.signOut({ scope: 'local' })
    .catch(() => undefined);
}

/**
 * Last resort when the server sign-out does not finish: deletes the encrypted session saved on
 * the phone, so the next launch starts signed out. Never throws.
 */
export async function forgetSessionOnPhone(): Promise<void> {
  await largeSecureStore.removeItem(AUTH_STORAGE_KEY).catch(() => undefined);
}

/**
 * Every way into an account. Each function throws AuthFlowError (with the message to show);
 * the session itself reaches the app through onAuthStateChange (sessionStore.ts).
 */

export type SocialResult = 'signedIn' | 'cancelled';

async function attempt<R extends { data: unknown; error: unknown }>(
  step: () => Promise<R>,
): Promise<R['data']> {
  let result: R;
  try {
    result = await step();
  } catch (error) {
    throw toAuthFlowError(error);
  }
  if (result.error) throw toAuthFlowError(result.error);
  return result.data;
}

export async function signInWithPassword(input: {
  email: string;
  password: string;
  captchaToken?: string;
}): Promise<void> {
  const { email, password, captchaToken } = input;
  await attempt(() =>
    getSupabase().auth.signInWithPassword({ email, password, options: { captchaToken } }),
  );
}

/** Creates the account; Supabase e-mails a 6-digit code that `verifySignUpCode` checks. */
export async function signUpWithEmail(input: {
  email: string;
  password: string;
  captchaToken?: string;
  locale: string;
}): Promise<void> {
  const { email, password, captchaToken, locale } = input;
  const data = await attempt(() =>
    getSupabase().auth.signUp({
      email,
      password,
      // Read by handle_new_user(): the 16+ declaration was ticked on the form.
      options: { captchaToken, data: { locale, age_confirmed: true } },
    }),
  );
  // An address that already has a confirmed account gets a fake success with no identities.
  if (data.user && data.user.identities?.length === 0) throw new AuthFlowError('userExists');
}

export async function verifySignUpCode(email: string, code: string): Promise<void> {
  await attempt(() => getSupabase().auth.verifyOtp({ email, token: code, type: 'signup' }));
}

export async function resendSignUpCode(email: string, captchaToken?: string): Promise<void> {
  await attempt(() =>
    getSupabase().auth.resend({ type: 'signup', email, options: { captchaToken } }),
  );
}

export async function requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
  await attempt(() => getSupabase().auth.resetPasswordForEmail(email, { captchaToken }));
}

/** The recovery code signs the user in; the new password is set right after. */
export async function resetPasswordWithCode(input: {
  email: string;
  code: string;
  password: string;
}): Promise<void> {
  const { email, code, password } = input;
  const auth = getSupabase().auth;
  await attempt(() => auth.verifyOtp({ email, token: code, type: 'recovery' }));
  await attempt(() => auth.updateUser({ password }));
}

function isCancel(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 'ERR_REQUEST_CANCELED'
  );
}

/** Native Sign in with Apple (iOS). The nonce ties Apple's token to this request. */
export async function signInWithApple(): Promise<SocialResult> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error) {
    if (isCancel(error)) return 'cancelled';
    throw toAuthFlowError(error);
  }
  if (!credential.identityToken) throw new AuthFlowError('generic', 'apple_no_token');
  const supabase = getSupabase();
  const data = await attempt(() =>
    supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken ?? '',
      nonce: rawNonce,
    }),
  );
  // Apple sends the name only on the very first sign-in; keep it if the profile has none.
  const firstName = credential.fullName?.givenName?.trim();
  if (firstName && data.user) {
    await supabase
      .from('profiles')
      .update({ first_name: firstName.slice(0, 50) })
      .eq('id', data.user.id)
      .is('first_name', null);
  }
  return 'signedIn';
}

/** Google through the system browser (works in Expo Go), PKCE code back in the redirect. */
export async function signInWithGoogle(): Promise<SocialResult> {
  const auth = getSupabase().auth;
  const redirectTo = Linking.createURL('auth/callback');
  const data = await attempt(() =>
    auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    }),
  );
  if (!data.url) throw new AuthFlowError('generic', 'oauth_no_url');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return 'cancelled';
  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new AuthFlowError('generic', 'oauth_no_code');
  await attempt(() => auth.exchangeCodeForSession(code));
  return 'signedIn';
}
