import type { MyProfileRow } from './api';

export const mockProfileRow: MyProfileRow = {
  id: 'user-tomek',
  first_name: 'Tomek',
  last_name: 'Wiśniewski',
  avatar_url: null,
  university: { id: 'uni-pollub', name: 'Politechnika Lubelska' },
  total_xp: 1240,
  tokens: 35,
  level: 3,
  level_xp_start: 750,
  next_level_xp: 1500,
};
