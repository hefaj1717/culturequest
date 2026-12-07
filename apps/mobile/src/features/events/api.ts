import { mockResponse } from '@/lib/mockApi';

import { buildMockEvents } from './mock';
import type { EventListItem } from './types';

/** Upcoming and ongoing events in the city, ordered by start time. */
export async function fetchEvents(): Promise<EventListItem[]> {
  return mockResponse(buildMockEvents(new Date()), []);
}
