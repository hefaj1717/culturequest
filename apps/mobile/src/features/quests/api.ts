import { mockResponse } from '@/lib/mockApi';

import { mockQuests } from './mock';
import type { QuestListItem } from './types';

export async function fetchMyQuests(): Promise<QuestListItem[]> {
  return mockResponse(mockQuests, []);
}
