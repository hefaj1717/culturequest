import '@/lib/i18n';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppGate } from '@/features/auth/useAppGate';
import { OfflineBanner } from '@/features/shell/components/OfflineBanner';
import { startNetworkSync, useIsOnline } from '@/lib/network';
import { persistOptions, queryClient } from '@/lib/queryClient';
import { initSentry, withSentry } from '@/lib/sentry';
import { toNavigationTheme, useAppFonts, useTheme } from '@/theme';
import { ErrorState, Screen, ScreenBannerContext } from '@/ui';

initSentry();
startNetworkSync();
void SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const theme = useTheme();
  const [fontsLoaded, fontError] = useAppFonts();
  const fontsReady = fontsLoaded || fontError !== null;
  const online = useIsOnline();

  useEffect(() => {
    // Root view colour shows behind screens during transitions and keyboard animations.
    void SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme.colors.background]);

  // Keep the splash screen until fonts are in, so text never jumps between fonts.
  if (!fontsReady) return null;

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <ThemeProvider value={toNavigationTheme(theme)}>
            <ScreenBannerContext.Provider value={online ? null : <OfflineBanner />}>
              <GatedStack />
            </ScreenBannerContext.Provider>
          </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Signed out → (auth). Signed in without finished onboarding → onboarding/. Otherwise the app.
 * Stack.Protected moves the user when the area changes (sign-in, sign-out, onboarding done).
 */
function GatedStack() {
  const theme = useTheme();
  const { area, retry, retrying } = useAppGate();

  useEffect(() => {
    if (area !== 'loading') void SplashScreen.hideAsync();
  }, [area]);

  if (area === 'loading') return null;
  if (area === 'onboardingError') {
    return (
      <Screen>
        <ErrorState onRetry={retry} retrying={retrying} />
      </Screen>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Protected guard={area === 'auth'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'onboarding'}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'app'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="event/[id]" />
        <Stack.Screen name="reward/[id]" />
        <Stack.Screen
          name="check-in/scan"
          options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="dev/ui" />
        <Stack.Screen name="dev/qr" />
      </Stack.Protected>
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});

export default withSentry(RootLayout);
