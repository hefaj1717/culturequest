/** Shape of a row from the planned `my_quests` view (quest + the user's progress). */
export type QuestStatus = 'in_progress' | 'available' | 'completed';

export interface QuestListItem {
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
