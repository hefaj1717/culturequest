/** The signed-in account as the app needs it. Tokens never leave the Supabase client. */
export interface AuthUser {
  id: string;
  email: string | null;
  /** Set once the 6-digit code from the sign-up e-mail was entered (or OAuth vouched for it). */
  emailConfirmedAt: string | null;
}

/**
 * - `loading`: reading the encrypted session from disk (splash screen stays up).
 * - `devBypass`: "Pomiń logowanie" in a development build – tabs with mock data, no account.
 */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'devBypass';
