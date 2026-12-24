import { gateView, resolveArea, type GateInput } from './gate';

const base: GateInput = {
  status: 'signedIn',
  welcomeHydrated: true,
  onboarding: undefined,
  onboardingFailed: false,
};

describe('resolveArea', () => {
  it('waits for the session and the welcome flag', () => {
    expect(resolveArea({ ...base, status: 'loading' })).toBe('loading');
    expect(resolveArea({ ...base, status: 'signedOut', welcomeHydrated: false })).toBe('loading');
  });

  it('sends signed-out users to sign-in', () => {
    expect(resolveArea({ ...base, status: 'signedOut' })).toBe('auth');
  });

  it('opens the tabs in the dev bypass', () => {
    expect(resolveArea({ ...base, status: 'devBypass' })).toBe('app');
  });

  it('routes signed-in users by onboarding state', () => {
    expect(resolveArea(base)).toBe('loading');
    expect(resolveArea({ ...base, onboarding: { completed: false } })).toBe('onboarding');
    expect(resolveArea({ ...base, onboarding: { completed: true } })).toBe('app');
  });

  it('trusts cached onboarding state even when the refresh fails (offline launch)', () => {
    expect(resolveArea({ ...base, onboarding: { completed: true }, onboardingFailed: true })).toBe(
      'app',
    );
  });

  it('shows an error only when there is nothing to go on', () => {
    expect(resolveArea({ ...base, onboardingFailed: true })).toBe('onboardingError');
  });
});

describe('gateView', () => {
  it('shows the routes once the area is known', () => {
    for (const area of ['auth', 'onboarding', 'app'] as const) {
      expect(gateView({ area, slow: true, paused: true })).toBe('stack');
    }
  });

  it('never leaves a blank screen while the area is unknown', () => {
    expect(gateView({ area: 'loading', slow: false, paused: false })).toBe('waiting');
    expect(gateView({ area: 'loading', slow: true, paused: false })).toBe('slow');
    expect(gateView({ area: 'loading', slow: false, paused: true })).toBe('offline');
  });

  it('offers a way out when the onboarding check failed', () => {
    expect(gateView({ area: 'onboardingError', slow: false, paused: false })).toBe('error');
  });
});
