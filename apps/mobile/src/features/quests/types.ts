export type QuestStatus = 'in_progress' | 'available' | 'completed';

/** A quest with the user's progress on it. */
export interface QuestListItem {
  id: string;
  title: string;
  status: QuestStatus;
  stopsTotal: number;
  stopsCompleted: number;
  durationMinutes: number;
  xpReward: number;
  imageUrl: string | null;
  imageBlurhash: string | null;
}
