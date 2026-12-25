import { router, Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { create } from 'zustand';

import OnboardingLayout from '@/app/onboarding/_layout';
import OnboardingStartRoute from '@/app/onboarding/index';

import type { OnboardingState } from './types';

const mockOnboardingStore = create<{ data: OnboardingState }>(() => ({
  data: { firstName: null, ageConfirmed: false, completed: false },
}));

// The route files read the profile through this hook; the test sets it directly.
jest.mock('./hooks', () => ({
  useOnboardingState: () => ({ data: mockOnboardingStore((state) => state.data) }),
}));

// Stands in for the gate: which root group the session allows.
const useArea = create<{ area: 'auth' | 'onboarding' }>(() => ({ area: 'auth' }));

function RootLayout() {
  const area = useArea((state) => state.area);
  return (
    <Stack>
      <Stack.Protected guard={area === 'auth'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'onboarding'}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

function page(label: string) {
  return function Page() {
    return <Text>{label}</Text>;
  };
}

// The real onboarding layout and entry route, so a lost <Redirect> would fail here.
const routes = {
  _layout: RootLayout,
  '(auth)/_layout': AuthLayout,
  '(auth)/sign-in': page('sign-in screen'),
  'onboarding/_layout': OnboardingLayout,
  'onboarding/index': OnboardingStartRoute,
  'onboarding/age': page('age screen'),
  'onboarding/name': page('name screen'),
  'onboarding/university': page('university screen'),
};

beforeEach(() => {
  useArea.setState({ area: 'auth' });
  mockOnboardingStore.setState({
    data: { firstName: null, ageConfirmed: false, completed: false },
  });
});

describe('onboarding entry', () => {
  it('opens the first missing step right after sign-in', async () => {
    await renderRouter(routes, { initialUrl: '/sign-in' });
    expect(screen.getByText('sign-in screen')).toBeOnTheScreen();

    await act(() => useArea.setState({ area: 'onboarding' }));

    expect(screen.getByText('age screen')).toBeOnTheScreen();
  });

  it('skips the steps the profile already has', async () => {
    mockOnboardingStore.setState({
      data: { firstName: 'Ola', ageConfirmed: true, completed: false },
    });
    await renderRouter(routes, { initialUrl: '/sign-in' });

    await act(() => useArea.setState({ area: 'onboarding' }));

    expect(screen.getByText('university screen')).toBeOnTheScreen();
  });

  it('goes on to the next step when a step returns to the entry', async () => {
    useArea.setState({ area: 'onboarding' });
    await renderRouter(routes, { initialUrl: '/onboarding' });
    expect(screen.getByText('age screen')).toBeOnTheScreen();

    // What the age screen does when it is done.
    await act(() =>
      mockOnboardingStore.setState({
        data: { firstName: null, ageConfirmed: true, completed: false },
      }),
    );
    await act(() => router.replace('/onboarding'));

    expect(screen.getByText('name screen')).toBeOnTheScreen();
  });
});
