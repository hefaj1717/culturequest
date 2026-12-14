import { router } from 'expo-router';

/** Opens the scanner (modal). `eventId`: the event the user tapped; the scanned code decides. */
export function openCheckIn(eventId?: string): void {
  router.push({ pathname: '/check-in/scan', params: eventId ? { eventId } : {} });
}
