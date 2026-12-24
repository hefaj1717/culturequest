import { Redirect } from 'expo-router';

import { WelcomeScreen } from '@/features/auth/WelcomeScreen';
import { useWelcomeStore } from '@/features/auth/welcomeStore';
import { trace } from '@/lib/debugTrace';

export default function WelcomeRoute() {
  const seen = useWelcomeStore((state) => state.seen);
  // TEMPORARY trace: `Redirect` renders nothing, so a stuck redirect is a blank screen.
  trace('welcome:render', { seen, renders: seen ? 'Redirect(/sign-in)' : 'WelcomeScreen' });
  return seen ? <Redirect href="/sign-in" /> : <WelcomeScreen />;
}
