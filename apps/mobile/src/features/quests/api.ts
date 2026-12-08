import { mockResponse } from '@/lib/mockApi';

import { mockQuestRows } from './mock';
import type { QuestListItem, QuestStatus } from './types';

/** Row of the planned `my_quests` view (quest + the user's progress). Stage 2: db-types. */
export interface QuestRow {
  id: string;
  title: string;
  status: QuestStatus;
  stops_total: number;
  stops_completed: number;
  duration_minutes: number;
  xp_reward: number;
  image_url: string | null;
  image_blurhash: string | null;
}

export function toQuestListItem(row: QuestRow): QuestListItem {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    stopsTotal: row.stops_total,
    stopsCompleted: row.stops_completed,
    durationMinutes: row.duration_minutes,
    xpReward: row.xp_reward,
    imageUrl: row.image_url,
    imageBlurhash: row.image_blurhash,
  };
}

export async function fetchMyQuests(): Promise<QuestListItem[]> {
  const rows = await mockResponse(mockQuestRows, []);
  return rows.map(toQuestListItem);
}
