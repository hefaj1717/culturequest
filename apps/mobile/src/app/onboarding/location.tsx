import { router } from 'expo-router';

import { LocationScreen } from '@/features/onboarding/LocationScreen';

export default function LocationRoute() {
  return <LocationScreen onDone={() => router.push('/onboarding/notifications')} />;
}
