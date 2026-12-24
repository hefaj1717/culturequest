import type { ConfirmErrorKey } from './types';

export const CODE_LENGTH = 6;

/**
 * What the barista typed or pasted, as up to 6 digits. A pasted QR payload (`cqr1.482913`) or
 * a code with spaces ("482 913") gives the same digits.
 */
export function normalizeCode(input: string): string {
  const withoutPrefix = input.trim().replace(/^cqr1\./i, '');
  return withoutPrefix.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export function isCompleteCode(code: string): boolean {
  return code.length === CODE_LENGTH;
}

const BY_REASON: Record<string, ConfirmErrorKey> = {
  invalid_code: 'invalid',
  code_expired: 'expired',
  own_code: 'ownCode',
  reward_unavailable: 'withdrawn',
  out_of_stock: 'outOfStock',
  insufficient_tokens: 'notEnoughTokens',
  rate_limited: 'rateLimited',
  not_allowed: 'notAllowed',
  not_authenticated: 'notAllowed',
  network: 'offline',
};

export function confirmErrorKey(reason: string | null | undefined): ConfirmErrorKey {
  return (reason && BY_REASON[reason]) || 'generic';
}
