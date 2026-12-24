import { useEffect, useState } from 'react';

import { useOnboardingState } from '@/features/onboarding/hooks';

import { GATE_SLOW_MS, gateView, resolveArea } from './gate';
import { useAuthStatus, useSignOut } from './hooks';
import { reloadSession, startSessionSync } from './sessionStore';
import { trace } from '@/lib/debugTrace';

import { useWelcomeHydrated } from './welcomeStore';

/** Starts following the session and tells the root layout which routes (or gate screen) to show. */
export function useAppGate() {
  const status = useAuthStatus();
  const onboarding = useOnboardingState();
  const signOut = useSignOut();
  const welcomeHydrated = useWelcomeHydrated();

  useEffect(() => startSessionSync(), []);

  const area = resolveArea({
    status,
    welcomeHydrated,
    onboarding: onboarding.data,
    onboardingFailed: onboarding.isError,
  });

  // Restarted on every new wait (sign-in, retry), so "slow" means slow for this attempt.
  const [slowSince, setSlowSince] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const waiting = area === 'loading';
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlowSince(Date.now()), GATE_SLOW_MS);
    return () => {
      clearTimeout(timer);
      setSlowSince(null);
    };
  }, [waiting, attempt]);

  // Signed in, no cached onboarding state, and TanStack holds the request until we are online.
  const view = gateView({
    area,
    slow: slowSince !== null,
    paused: status === 'signedIn' && onboarding.fetchStatus === 'paused',
  });

  // TEMPORARY trace: render = what this render computed, commit = what React actually applied.
  trace('gate:render', {
    status,
    welcomeHydrated,
    area,
    view,
    fetchStatus: onboarding.fetchStatus,
    hasOnboardingData: onboarding.data !== undefined,
  });
  useEffect(() => {
    trace('gate:commit', { status, area, view });
  });

  return {
    area,
    view,
    retry: () => {
      setAttempt((n) => n + 1);
      if (status === 'loading') reloadSession();
      else void onboarding.refetch();
    },
    retrying: onboarding.isFetching,
    signOut: () => signOut.mutate(),
    signingOut: signOut.isPending,
  };
}
