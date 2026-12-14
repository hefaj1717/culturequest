import { Redirect } from 'expo-router';

import { WelcomeScreen } from '@/features/auth/WelcomeScreen';
import { useWelcomeStore } from '@/features/auth/welcomeStore';

export default function WelcomeRoute() {
  const seen = useWelcomeStore((state) => state.seen);
  return seen ? <Redirect href="/sign-in" /> : <WelcomeScreen />;
}
