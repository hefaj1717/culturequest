import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  requestPasswordReset,
  resendSignUpCode,
  resetPasswordWithCode,
  signInWithApple,
  signInWithGoogle,
  signInWithPassword,
  signOutOnServer,
  signUpWithEmail,
  verifySignUpCode,
} from './api';
import { signOut, useSessionStore, withSessionHeld } from './sessionStore';

/**
 * Auth steps always run, even when NetInfo says offline: paused they would spin forever on the
 * button. Offline they fail fast, and a server that does not answer is cut off by the request
 * timeout (lib/fetchWithTimeout.ts); either way the screen shows "Brak połączenia".
 */
const AUTH_NETWORK_MODE = 'always';

export function useAuthStatus() {
  return useSessionStore((state) => state.status);
}

export function useAuthUser() {
  return useSessionStore((state) => state.user);
}

export function useSignOut() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: signOut,
  });
}

export function useSignIn() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: signInWithPassword,
  });
}

export function useSignUp() {
  const { i18n } = useTranslation();
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: (input: { email: string; password: string; captchaToken?: string }) =>
      signUpWithEmail({ ...input, locale: i18n.language }),
  });
}

export function useVerifySignUpCode() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: ({ email, code }: { email: string; code: string }) => verifySignUpCode(email, code),
  });
}

export function useResendSignUpCode() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: ({ email, captchaToken }: { email: string; captchaToken?: string }) =>
      resendSignUpCode(email, captchaToken),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: ({ email, captchaToken }: { email: string; captchaToken?: string }) =>
      requestPasswordReset(email, captchaToken),
  });
}

/**
 * Keeps the user on the reset screen until the new password is saved. If saving fails after
 * the code signed them in, the half-finished session is dropped so they can try again.
 */
export function useResetPassword() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: (input: { email: string; code: string; password: string }) =>
      withSessionHeld(async () => {
        try {
          await resetPasswordWithCode(input);
        } catch (error) {
          await signOutOnServer().catch(() => undefined);
          throw error;
        }
      }),
  });
}

export function useSocialSignIn() {
  return useMutation({
    networkMode: AUTH_NETWORK_MODE,
    mutationFn: (provider: 'apple' | 'google') =>
      provider === 'apple' ? signInWithApple() : signInWithGoogle(),
  });
}
