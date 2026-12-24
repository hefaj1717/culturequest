import type { RankingPeriod } from './types';
import type { UniversityRankingRow, UniversityRow } from './api';

// Dev bypass only ("Pomiń logowanie"). Names are real Lublin universities, numbers made up.
export const mockUniversityRows: UniversityRow[] = [
  { id: 'uni-umcs', name: 'Uniwersytet Marii Curie-Skłodowskiej', short_name: 'UMCS' },
  { id: 'uni-kul', name: 'Katolicki Uniwersytet Lubelski Jana Pawła II', short_name: 'KUL' },
  { id: 'uni-um', name: 'Uniwersytet Medyczny w Lublinie', short_name: 'Uniwersytet Medyczny' },
  { id: 'uni-pollub', name: 'Politechnika Lubelska', short_name: 'Politechnika Lubelska' },
  {
    id: 'uni-up',
    name: 'Uniwersytet Przyrodniczy w Lublinie',
    short_name: 'Uniwersytet Przyrodniczy',
  },
];

const MONTH: [string, number, number][] = [
  ['uni-umcs', 412, 38],
  ['uni-kul', 398, 31],
  ['uni-um', 371, 12],
  ['uni-pollub', 356, 27],
];

const YEAR: [string, number, number][] = [
  ['uni-kul', 2210, 64],
  ['uni-umcs', 2105, 81],
  ['uni-pollub', 1980, 52],
  ['uni-um', 1720, 20],
  ['uni-up', 1650, 9],
];

const MOCK_MY_UNIVERSITY = 'uni-pollub';

export function mockRankingRows(period: RankingPeriod): UniversityRankingRow[] {
  return (period === 'month' ? MONTH : YEAR).map(([id, avgXp, active], index) => {
    const university = mockUniversityRows.find((row) => row.id === id);
    return {
      university_id: id,
      name: university?.name ?? id,
      short_name: university?.short_name ?? id,
      rank: index + 1,
      avg_xp: avgXp,
      active_students: active,
      is_mine: id === MOCK_MY_UNIVERSITY,
    };
  });
}

/** Kept for the home section tests: this month's rows. */
export const mockMonthlyRankingRows = mockRankingRows('month');
