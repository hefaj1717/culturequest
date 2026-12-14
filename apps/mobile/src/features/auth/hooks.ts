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

export function useAuthStatus() {
  return useSessionStore((state) => state.status);
}

export function useAuthUser() {
  return useSessionStore((state) => state.user);
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut });
}

export function useSignIn() {
  return useMutation({ mutationFn: signInWithPassword });
}

export function useSignUp() {
  const { i18n } = useTranslation();
  return useMutation({
    mutationFn: (input: { email: string; password: string; captchaToken?: string }) =>
      signUpWithEmail({ ...input, locale: i18n.language }),
  });
}

export function useVerifySignUpCode() {
  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) => verifySignUpCode(email, code),
  });
}

export function useResendSignUpCode() {
  return useMutation({
    mutationFn: ({ email, captchaToken }: { email: string; captchaToken?: string }) =>
      resendSignUpCode(email, captchaToken),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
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
    mutationFn: (provider: 'apple' | 'google') =>
      provider === 'apple' ? signInWithApple() : signInWithGoogle(),
  });
}
