import '@/lib/i18n';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack, ThemeProvider, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GateScreen } from '@/features/auth/components/GateScreen';
import { useAppGate } from '@/features/auth/useAppGate';
import { OfflineBanner } from '@/features/shell/components/OfflineBanner';
import { trace } from '@/lib/debugTrace';
import { startNetworkSync, useIsOnline } from '@/lib/network';
import { hydratePreferences, usePreferences } from '@/lib/preferences';
import { persistOptions, queryClient } from '@/lib/queryClient';
import { initSentry, withSentry } from '@/lib/sentry';
import { toNavigationTheme, useAppFonts, useTheme } from '@/theme';
import { ScreenBannerContext } from '@/ui';

initSentry();
startNetworkSync();
void hydratePreferences();
void SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const theme = useTheme();
  const [fontsLoaded, fontError] = useAppFonts();
  const fontsReady = fontsLoaded || fontError !== null;
  const preferencesReady = usePreferences((state) => state.ready);
  const online = useIsOnline();

  useEffect(() => {
    // Root view colour shows behind screens during transitions and keyboard animations.
    void SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme.colors.background]);

  // Keep the splash screen until fonts and the saved theme and language are in, so text never
  // jumps between fonts and the app never flashes in the wrong theme.
  if (!fontsReady || !preferencesReady) return null;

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
 * While the area is unknown (e.g. right after sign-in) a gate screen is shown, never nothing.
 */
function GatedStack() {
  const theme = useTheme();
  const gate = useAppGate();
  const { area, view } = gate;
  const segments = useSegments();

  // TEMPORARY trace: what the root receives and renders, and where the router thinks we are.
  const renders = view !== 'stack' ? `GateScreen(${view})` : `Stack(guard=${area})`;
  trace('layout:render', { area, view, renders, segments: segments.join('/') });
  useEffect(() => {
    trace('layout:commit', { area, view, renders, segments: segments.join('/') });
  });

  useEffect(() => {
    // The splash covers the quiet waiting screen; anything with a message must be visible.
    if (view !== 'waiting') void SplashScreen.hideAsync();
  }, [view]);

  if (view !== 'stack') {
    return (
      <GateScreen
        view={view}
        onRetry={gate.retry}
        retrying={gate.retrying}
        onSignOut={gate.signOut}
        signingOut={gate.signingOut}
      />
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
        <Stack.Screen name="partner/confirm" />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="university/[id]" />
        <Stack.Screen
          name="reward/redeem/[id]"
          options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
        />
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
