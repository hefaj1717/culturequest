import { mockResponse } from '@/lib/mockApi';

export async function fetchUnreadCount(): Promise<number> {
  return mockResponse(2, 0);
}
