import { WelcomeScreen } from '@/features/auth/WelcomeScreen';

/** Shown only until the intro is seen; (auth)/_layout sends everyone else to sign-in. */
export default function WelcomeRoute() {
  return <WelcomeScreen />;
}
