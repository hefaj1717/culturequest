import { Stack } from 'expo-router';

import { useWelcomeStore } from '@/features/auth/welcomeStore';
import { useTheme } from '@/theme';

export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const { colors } = useTheme();
  const seen = useWelcomeStore((state) => state.seen);
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTitle: '',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {/*
        Seen intro → sign-in, decided by the router in the same render. A <Redirect> on the
        welcome screen fired before sign-out had moved the router into (auth), so it was lost
        and the empty welcome route stayed on screen.
      */}
      <Stack.Protected guard={!seen} redirectTo={{ name: 'sign-in' }}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
    </Stack>
  );
}
