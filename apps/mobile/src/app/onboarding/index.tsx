import { Redirect } from 'expo-router';

import { useOnboardingState } from '@/features/onboarding/hooks';
import { firstOnboardingStep } from '@/features/onboarding/logic';

/** Entry of onboarding: jumps to the first step the profile still needs. */
export default function OnboardingStartRoute() {
  const { data } = useOnboardingState();
  if (!data) return null;
  return <Redirect href={`/onboarding/${firstOnboardingStep(data)}`} />;
}
