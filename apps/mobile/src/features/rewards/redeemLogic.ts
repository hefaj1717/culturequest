import type { RedemptionStatus } from './types';

/** Phone clock minus server clock, measured when an answer with `server_now` arrives. */
export function serverOffsetMs(serverNow: string, receivedAtMs: number): number {
  return new Date(serverNow).getTime() - receivedAtMs;
}

/** Whole seconds left on the server clock (never negative). */
export function secondsLeft(expiresAt: string, offsetMs: number, phoneNowMs: number): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - (phoneNowMs + offsetMs)) / 1000));
}

/** "4:59", "0:07". */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "4 8 2 9 1 3": screen readers read a spaced code digit by digit, not as a number. */
export function spokenCode(code: string): string {
  return code.split('').join(' ');
}

/**
 * What the code screen shows. The server status wins; at zero on our side we ask once more
 * before saying "Kod wygasł" (the barista may have confirmed in the last second).
 */
export type RedeemView = 'active' | 'checking' | 'confirmed' | 'expired' | 'cancelled';

export function redeemView(status: RedemptionStatus, secondsRemaining: number): RedeemView {
  if (status === 'confirmed') return 'confirmed';
  if (status === 'cancelled') return 'cancelled';
  if (status === 'expired') return 'expired';
  return secondsRemaining > 0 ? 'active' : 'checking';
}

/** Polling stops once the code reached a final state. */
export function isFinal(view: RedeemView): boolean {
  return view === 'confirmed' || view === 'expired' || view === 'cancelled';
}

/** Translation keys under `rewards.redeemError`. */
export type RedeemErrorKey =
  | 'notAuthenticated'
  | 'notAllowed'
  | 'rateLimited'
  | 'unavailable'
  | 'notNow'
  | 'cooldown'
  | 'outOfStock'
  | 'insufficientTokens'
  | 'tryAgain'
  | 'offline'
  | 'generic';

const BY_REASON: Record<string, RedeemErrorKey> = {
  not_authenticated: 'notAuthenticated',
  not_allowed: 'notAllowed',
  rate_limited: 'rateLimited',
  reward_unavailable: 'unavailable',
  reward_not_available_now: 'notNow',
  cooldown: 'cooldown',
  out_of_stock: 'outOfStock',
  insufficient_tokens: 'insufficientTokens',
  try_again: 'tryAgain',
  network: 'offline',
};

export function redeemErrorKey(reason: string | null | undefined): RedeemErrorKey {
  return (reason && BY_REASON[reason]) || 'generic';
}

/** A fetch that never reached the server (offline, timeout, DNS). */
export function isNetworkFailure(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const name = (error as { name?: unknown }).name;
  const message = (error as { message?: unknown }).message;
  return (
    error instanceof TypeError ||
    name === 'AbortError' ||
    (typeof message === 'string' &&
      /network request failed|failed to fetch|abort|timed out/i.test(message))
  );
}
