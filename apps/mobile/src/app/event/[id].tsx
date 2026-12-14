import { useLocalSearchParams } from 'expo-router';

import { EventDetailsScreen } from '@/features/events/EventDetailsScreen';

export default function EventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EventDetailsScreen eventId={id} />;
}
