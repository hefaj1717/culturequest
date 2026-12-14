import { useEffect, useState } from 'react';

import { useOnboardingState } from '@/features/onboarding/hooks';

import { resolveArea } from './gate';
import { useAuthStatus } from './hooks';
import { startSessionSync } from './sessionStore';
import { useWelcomeStore } from './welcomeStore';

/** Starts following the session and tells the root layout which routes to allow. */
export function useAppGate() {
  const status = useAuthStatus();
  const onboarding = useOnboardingState();
  const [welcomeHydrated, setWelcomeHydrated] = useState(() =>
    useWelcomeStore.persist.hasHydrated(),
  );

  useEffect(() => startSessionSync(), []);
  useEffect(() => {
    if (welcomeHydrated) return;
    return useWelcomeStore.persist.onFinishHydration(() => setWelcomeHydrated(true));
  }, [welcomeHydrated]);

  const area = resolveArea({
    status,
    welcomeHydrated,
    onboarding: onboarding.data,
    onboardingFailed: onboarding.isError,
  });
  return {
    area,
    retry: () => void onboarding.refetch(),
    retrying: onboarding.isFetching,
  };
}
