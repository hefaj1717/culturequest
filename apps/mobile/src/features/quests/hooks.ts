import { useQuery } from '@tanstack/react-query';

import { fetchMyQuests } from './api';
import type { QuestListItem } from './types';

export const questKeys = {
  all: ['quests'] as const,
  mine: () => [...questKeys.all, 'mine'] as const,
};

export function useMyQuests() {
  return useQuery({ queryKey: questKeys.mine(), queryFn: fetchMyQuests });
}

/** The quest to show on Home: the one in progress, otherwise a suggestion. */
export function pickHomeQuest(
  quests: QuestListItem[],
): { quest: QuestListItem; suggested: boolean } | null {
  const active = quests.find((quest) => quest.status === 'in_progress');
  if (active) return { quest: active, suggested: false };
  const available = quests.find((quest) => quest.status === 'available');
  return available ? { quest: available, suggested: true } : null;
}
