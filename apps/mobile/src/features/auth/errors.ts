import { SupabaseNotConfiguredError } from '@/lib/supabase';

/** Translation keys under `auth.errors` shown when a sign-in step fails. */
export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'userExists'
  | 'weakPassword'
  | 'captcha'
  | 'rateLimited'
  | 'codeInvalid'
  | 'samePassword'
  | 'network'
  | 'notConfigured'
  | 'generic';

/** A failed auth step with the message to show. `code` stays for logs, never for the UI. */
export class AuthFlowError extends Error {
  readonly key: AuthErrorKey;

  constructor(key: AuthErrorKey, code?: string) {
    super(code ?? key);
    this.name = 'AuthFlowError';
    this.key = key;
  }
}

const BY_CODE: Record<string, AuthErrorKey> = {
  invalid_credentials: 'invalidCredentials',
  email_not_confirmed: 'emailNotConfirmed',
  user_already_exists: 'userExists',
  email_exists: 'userExists',
  weak_password: 'weakPassword',
  captcha_failed: 'captcha',
  over_email_send_rate_limit: 'rateLimited',
  over_request_rate_limit: 'rateLimited',
  otp_expired: 'codeInvalid',
  same_password: 'samePassword',
};

function readField(error: object, field: 'code' | 'status' | 'name'): unknown {
  return field in error ? (error as Record<typeof field, unknown>)[field] : undefined;
}

/** Maps anything Supabase Auth (or fetch) throws to the message we show. */
export function toAuthFlowError(error: unknown): AuthFlowError {
  if (error instanceof AuthFlowError) return error;
  if (error instanceof SupabaseNotConfiguredError) return new AuthFlowError('notConfigured');
  if (typeof error !== 'object' || error === null) return new AuthFlowError('generic');

  const code = readField(error, 'code');
  if (typeof code === 'string' && code in BY_CODE) {
    return new AuthFlowError(BY_CODE[code] ?? 'generic', code);
  }
  // supabase-js reports a failed fetch (offline, DNS, timeout) as a retryable error with status 0;
  // our request timeout (lib/fetchWithTimeout.ts) is an AbortError.
  const name = readField(error, 'name');
  const status = readField(error, 'status');
  if (
    name === 'AuthRetryableFetchError' ||
    name === 'AbortError' ||
    status === 0 ||
    error instanceof TypeError
  ) {
    return new AuthFlowError('network', typeof code === 'string' ? code : undefined);
  }
  if (status === 429) return new AuthFlowError('rateLimited');
  return new AuthFlowError('generic', typeof code === 'string' ? code : undefined);
}
