import { useLocalSearchParams } from 'expo-router';

import { CheckInScreen } from '@/features/check-in/CheckInScreen';

export default function CheckInRoute() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  return <CheckInScreen openedFromEventId={eventId ?? null} />;
}
