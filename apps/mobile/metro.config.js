// Expo configures Metro for monorepos automatically; Sentry wraps it to add debug IDs to bundles.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
