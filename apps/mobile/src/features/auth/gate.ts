import type { AuthStatus } from './types';

/** Which group of routes the user may see. `loading` keeps the splash screen up. */
export type AppArea = 'loading' | 'auth' | 'onboarding' | 'app' | 'onboardingError';

export interface GateInput {
  status: AuthStatus;
  welcomeHydrated: boolean;
  onboarding: { completed: boolean } | undefined;
  onboardingFailed: boolean;
}

export function resolveArea({
  status,
  welcomeHydrated,
  onboarding,
  onboardingFailed,
}: GateInput): AppArea {
  if (status === 'loading' || !welcomeHydrated) return 'loading';
  if (status === 'devBypass') return 'app';
  if (status === 'signedOut') return 'auth';
  // Signed in. Cached state (offline launch) is enough to decide.
  if (onboarding) return onboarding.completed ? 'app' : 'onboarding';
  return onboardingFailed ? 'onboardingError' : 'loading';
}

/** After this long without a decision, the waiting screen offers "Spróbuj ponownie" and "Wyloguj". */
export const GATE_SLOW_MS = 10_000;

/** What the root shows. `stack` = the routes of the area; everything else is a gate screen. */
export type GateView = 'stack' | 'waiting' | 'slow' | 'offline' | 'error';

/**
 * Never a blank screen: while the area is unknown we show a quiet waiting screen (under the
 * splash at first), and after GATE_SLOW_MS, or at once when the check is paused because the
 * phone is offline, a way out.
 */
export function gateView(input: { area: AppArea; slow: boolean; paused: boolean }): GateView {
  if (input.area === 'onboardingError') return 'error';
  if (input.area !== 'loading') return 'stack';
  if (input.paused) return 'offline';
  return input.slow ? 'slow' : 'waiting';
}
