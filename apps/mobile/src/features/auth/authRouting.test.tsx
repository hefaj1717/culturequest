import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { create } from 'zustand';

import AuthLayout from '@/app/(auth)/_layout';
import WelcomeRoute from '@/app/(auth)/welcome';

import { useWelcomeStore } from './welcomeStore';

// The slides use Image and Reanimated, which expo-router/testing-library replaces with an empty
// mock. The routing under test lives in the route files, so the slides stand in as plain text.
jest.mock('./WelcomeScreen', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return { WelcomeScreen: () => <MockText>welcome screen</MockText> };
});

// Stands in for the gate: which root group the session allows.
const useArea = create<{ area: 'auth' | 'app' }>(() => ({ area: 'app' }));

function RootLayout() {
  const area = useArea((state) => state.area);
  return (
    <Stack>
      <Stack.Protected guard={area === 'auth'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'app'}>
        <Stack.Screen name="settings" />
      </Stack.Protected>
    </Stack>
  );
}

function SignInPage() {
  return <Text>sign-in screen</Text>;
}

function SettingsPage() {
  return <Text>settings screen</Text>;
}

// The real (auth) layout and welcome route, so a <Redirect> coming back would fail here.
const routes = {
  _layout: RootLayout,
  '(auth)/_layout': AuthLayout,
  '(auth)/welcome': WelcomeRoute,
  '(auth)/sign-in': SignInPage,
  settings: SettingsPage,
};

beforeEach(() => {
  useArea.setState({ area: 'app' });
  useWelcomeStore.setState({ seen: false });
});

describe('(auth) routing', () => {
  it('shows sign-in, not an empty screen, after signing out from settings', async () => {
    useWelcomeStore.setState({ seen: true });
    await renderRouter(routes, { initialUrl: '/settings' });
    expect(screen.getByText('settings screen')).toBeOnTheScreen();

    await act(() => useArea.setState({ area: 'auth' }));

    // The router swaps the blocked welcome route for sign-in in the same render.
    expect(screen.getByText('sign-in screen')).toBeOnTheScreen();
    expect(screen.queryByText('welcome screen')).toBeNull();
  });

  it('shows the intro after signing out when it was never seen', async () => {
    const router = await renderRouter(routes, { initialUrl: '/settings' });

    await act(() => useArea.setState({ area: 'auth' }));

    expect(router.getPathname()).toBe('/welcome');
    expect(screen.getByText('welcome screen')).toBeOnTheScreen();
  });

  it('moves from the intro to sign-in once it is seen', async () => {
    useArea.setState({ area: 'auth' });
    const router = await renderRouter(routes, { initialUrl: '/welcome' });
    expect(screen.getByText('welcome screen')).toBeOnTheScreen();

    await act(() => useWelcomeStore.getState().markSeen());

    expect(router.getPathname()).toBe('/sign-in');
    expect(screen.getByText('sign-in screen')).toBeOnTheScreen();
  });
});
