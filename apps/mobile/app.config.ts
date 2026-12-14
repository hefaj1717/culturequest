import type { ConfigContext, ExpoConfig } from 'expo/config';

// Splash and adaptive icon backgrounds must be static values at build time, so they mirror
// `colors.light.background` / `colors.dark.background` from src/theme/tokens.ts.
const SPLASH_LIGHT = '#FAF6F0';
const SPLASH_DARK = '#17171C';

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
