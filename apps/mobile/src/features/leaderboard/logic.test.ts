import { selectPodiumWithMine } from './logic';
import { mockMonthlyRanking } from './mock';

describe('selectPodiumWithMine', () => {
  it('returns the top three and my university when it is lower', () => {
    const { podium, mine } = selectPodiumWithMine([...mockMonthlyRanking].reverse());
    expect(podium.map((row) => row.short_name)).toEqual(['UMCS', 'KUL', 'Uniwersytet Medyczny']);
    expect(mine?.short_name).toBe('Politechnika Lubelska');
  });

  it('does not repeat my university when it is on the podium', () => {
    const rows = mockMonthlyRanking.map((row) => ({ ...row, is_mine: row.rank === 2 }));
    expect(selectPodiumWithMine(rows).mine).toBeNull();
  });

  it('handles an empty ranking', () => {
    expect(selectPodiumWithMine([])).toEqual({ podium: [], mine: null });
  });
});
