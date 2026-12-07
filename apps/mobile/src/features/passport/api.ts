import { mockResponse } from '@/lib/mockApi';

import { mockCheckInHistory, mockStamps } from './mock';
import type { CheckInHistoryItem, PassportStamp } from './types';

export async function fetchPassport(): Promise<PassportStamp[]> {
  return mockResponse(
    mockStamps,
    mockStamps.map((stamp) => ({ ...stamp, collected_at: null })),
  );
}

export async function fetchVisitHistory(): Promise<CheckInHistoryItem[]> {
  return mockResponse(mockCheckInHistory, []);
}
