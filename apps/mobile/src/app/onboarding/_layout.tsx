import { Stack } from 'expo-router';

import { useOnboardingState } from '@/features/onboarding/hooks';
import { firstOnboardingStep } from '@/features/onboarding/logic';
import { useTheme } from '@/theme';

export default function OnboardingLayout() {
  const { colors } = useTheme();
  const { data } = useOnboardingState();
  // The gate opens onboarding only once this is known; until then the entry route shows nothing.
  const firstStep = data ? firstOnboardingStep(data) : null;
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
      {/*
        /onboarding opens the first step the profile still needs, decided by the router in the
        same render. A <Redirect> in the entry route ran while sign-in was still moving the router
        out of (auth), so it was lost and the empty entry route stayed on screen.
      */}
      <Stack.Protected
        guard={firstStep === null}
        redirectTo={firstStep ? { name: firstStep } : undefined}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
