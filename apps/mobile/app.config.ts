import type { ConfigContext, ExpoConfig } from 'expo/config';

// Splash and adaptive icon backgrounds must be static values at build time, so they mirror
// `colors.light.background` / `colors.dark.background` from src/theme/tokens.ts.
const SPLASH_LIGHT = '#FAF6F0';
const SPLASH_DARK = '#17171C';

// Google Maps SDK for Android. Ships inside the APK by design (Google reads it from the
// manifest), so it is restricted in Google Cloud to package pl.culturequest.app + the signing
// SHA-1. Set as an EAS environment variable for builds; Expo Go uses its own key.
const GOOGLE_MAPS_ANDROID_API_KEY = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'CultureQuest',
  slug: 'culturequest',
  scheme: 'culturequest',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'pl.culturequest.app',
    supportsTablet: false,
  },
  android: {
    package: 'pl.culturequest.app',
    adaptiveIcon: {
      backgroundColor: SPLASH_LIGHT,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    ...(GOOGLE_MAPS_ANDROID_API_KEY
      ? { config: { googleMaps: { apiKey: GOOGLE_MAPS_ANDROID_API_KEY } } }
      : {}),
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-localization',
    'expo-secure-store',
    'expo-web-browser',
    [
      'expo-camera',
      {
        cameraPermission:
          'Aparatem skanujesz kod QR przy wejściu na wydarzenie. Nie robimy ani nie zapisujemy zdjęć.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-location',
      {
        // Only while the app is in use, only at check-in. The server stores the distance, not the position.
        locationWhenInUsePermission:
          'Przy check-inie sprawdzamy, czy jesteś przy wejściu. Zapisujemy tylko odległość, nie Twoją pozycję.',
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 76,
        backgroundColor: SPLASH_LIGHT,
        dark: { backgroundColor: SPLASH_DARK },
      },
    ],
    [
      '@sentry/react-native/expo',
      {
        // Source map upload runs only when SENTRY_AUTH_TOKEN is set in the EAS environment.
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
