import { router } from 'expo-router';

import { NameScreen } from '@/features/onboarding/NameScreen';

export default function NameRoute() {
  return <NameScreen onDone={() => router.replace('/onboarding')} />;
}
