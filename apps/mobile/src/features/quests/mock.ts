import type { QuestListItem } from './types';

export const mockQuests: QuestListItem[] = [
  {
    id: 'quest-czterech-kultur',
    title: 'Lublin czterech kultur',
    status: 'in_progress',
    stops_total: 4,
    stops_completed: 2,
    duration_minutes: 120,
    xp_reward: 200,
    image_url: null,
    image_blurhash: null,
  },
  {
    id: 'quest-studencki-lublin',
    title: 'Studencki Lublin po zmroku',
    status: 'available',
    stops_total: 3,
    stops_completed: 0,
    duration_minutes: 90,
    xp_reward: 150,
    image_url: null,
    image_blurhash: null,
  },
];
