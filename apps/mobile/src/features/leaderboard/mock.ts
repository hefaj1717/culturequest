import type { UniversityRankingRow } from './api';

export const mockMonthlyRankingRows: UniversityRankingRow[] = [
  {
    university_id: 'uni-umcs',
    name: 'Uniwersytet Marii Curie-Skłodowskiej',
    short_name: 'UMCS',
    rank: 1,
    avg_xp: 412,
    is_mine: false,
  },
  {
    university_id: 'uni-kul',
    name: 'Katolicki Uniwersytet Lubelski Jana Pawła II',
    short_name: 'KUL',
    rank: 2,
    avg_xp: 398,
    is_mine: false,
  },
  {
    university_id: 'uni-um',
    name: 'Uniwersytet Medyczny w Lublinie',
    short_name: 'Uniwersytet Medyczny',
    rank: 3,
    avg_xp: 371,
    is_mine: false,
  },
  {
    university_id: 'uni-pollub',
    name: 'Politechnika Lubelska',
    short_name: 'Politechnika Lubelska',
    rank: 4,
    avg_xp: 356,
    is_mine: true,
  },
  {
    university_id: 'uni-up',
    name: 'Uniwersytet Przyrodniczy w Lublinie',
    short_name: 'Uniwersytet Przyrodniczy',
    rank: 5,
    avg_xp: 330,
    is_mine: false,
  },
];
