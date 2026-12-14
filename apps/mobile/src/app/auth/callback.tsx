import { Redirect } from 'expo-router';

/**
 * Target of the Google sign-in redirect. expo-web-browser normally catches it; if Android opens
 * the link in the app instead, go home and let the root layout route by session.
 */
export default function AuthCallbackRoute() {
  return <Redirect href="/" />;
}
