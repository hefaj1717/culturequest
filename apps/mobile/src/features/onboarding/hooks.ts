import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthUser } from '@/features/auth/hooks';

import { completeOnboarding, confirmAge, fetchOnboardingState, saveFirstName } from './api';

/**
 * Under the persisted `profile` root on purpose: after the first launch the app opens the
 * tabs offline instead of blocking on this check.
 */
export const onboardingKeys = {
  state: (userId: string) => ['profile', 'onboarding', userId] as const,
};

export function useOnboardingState() {
  const user = useAuthUser();
  return useQuery({
    queryKey: onboardingKeys.state(user?.id ?? 'none'),
    queryFn: () => fetchOnboardingState(user?.id ?? ''),
    enabled: user !== null,
  });
}

function useOnboardingMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const queryClient = useQueryClient();
  const user = useAuthUser();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      user ? queryClient.invalidateQueries({ queryKey: onboardingKeys.state(user.id) }) : undefined,
  });
}

export function useConfirmAge() {
  return useOnboardingMutation(confirmAge);
}

export function useSaveFirstName() {
  const user = useAuthUser();
  return useOnboardingMutation((firstName: string) => saveFirstName(user?.id ?? '', firstName));
}

/** Last step. The refetched state flips `completed`, and the root layout opens the tabs. */
export function useCompleteOnboarding() {
  return useOnboardingMutation(completeOnboarding);
}
