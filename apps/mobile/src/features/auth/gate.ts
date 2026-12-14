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
