import { isPersistableQueryKey } from '@/lib/queryPersistence';

import { toOnboardingState } from './api';
import { onboardingKeys } from './hooks';
import { firstOnboardingStep } from './logic';

describe('toOnboardingState', () => {
  it('turns timestamps into flags', () => {
    expect(
      toOnboardingState({
        first_name: 'Ola',
        age_confirmed_at: '2026-12-14T10:00:00Z',
        onboarding_completed_at: null,
      }),
    ).toEqual({ firstName: 'Ola', ageConfirmed: true, completed: false });
  });
});

describe('firstOnboardingStep', () => {
  it('asks for what is missing first', () => {
    expect(firstOnboardingStep({ firstName: null, ageConfirmed: false, completed: false })).toBe(
      'age',
    );
    expect(firstOnboardingStep({ firstName: null, ageConfirmed: true, completed: false })).toBe(
      'name',
    );
    expect(firstOnboardingStep({ firstName: 'Ola', ageConfirmed: true, completed: false })).toBe(
      'university',
    );
  });
});

describe('onboarding cache key', () => {
  it('is persisted, so an offline launch can still open the tabs', () => {
    expect(isPersistableQueryKey(onboardingKeys.state('u1'))).toBe(true);
  });
});
