import type { OnboardingState, OnboardingStep } from './types';

/** First screen to show: what is missing from the profile, otherwise the university. */
export function firstOnboardingStep(state: OnboardingState): OnboardingStep {
  if (!state.ageConfirmed) return 'age';
  if (!state.firstName) return 'name';
  return 'university';
}
