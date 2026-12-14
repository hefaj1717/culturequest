import { router } from 'expo-router';

import { AgeScreen } from '@/features/onboarding/AgeScreen';

export default function AgeRoute() {
  return <AgeScreen onDone={() => router.replace('/onboarding')} />;
}
