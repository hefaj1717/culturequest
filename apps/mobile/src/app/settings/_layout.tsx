import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

/** Settings and the university flows reused from onboarding, with a plain back button. */
export default function SettingsLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTitle: '',
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="delete-account" options={{ presentation: 'modal', headerShown: false }} />
    </Stack>
  );
}
