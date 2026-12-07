import * as Sentry from '@sentry/react-native';
import type { ComponentType } from 'react';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

/** Sentry is fully off when no DSN is configured (local development by default). */
export const isSentryEnabled = typeof dsn === 'string' && dsn.length > 0;

export function initSentry(): void {
  if (!isSentryEnabled) return;
  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : 'production',
    // GDPR: no IP addresses, cookies or user identifiers unless we add them explicitly.
    sendDefaultPii: false,
    tracesSampleRate: __DEV__ ? 1 : 0.2,
  });
}

export function withSentry<P extends Record<string, unknown>>(
  component: ComponentType<P>,
): ComponentType<P> {
  return isSentryEnabled ? Sentry.wrap(component) : component;
}
