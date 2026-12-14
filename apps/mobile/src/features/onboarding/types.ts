/** What the root layout needs to decide between onboarding and the tabs. */
export interface OnboardingState {
  firstName: string | null;
  ageConfirmed: boolean;
  completed: boolean;
}

/** Steps in order. Age and name are skipped when already known. */
export type OnboardingStep =
  'age' | 'name' | 'university' | 'student-email' | 'location' | 'notifications';
