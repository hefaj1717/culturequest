import { toUniversityRank } from './api';
import { myRankingNote, selectPodiumWithMine } from './logic';
import { mockMonthlyRankingRows } from './mock';

const ranking = mockMonthlyRankingRows.map(toUniversityRank);

describe('toUniversityRank', () => {
  it('maps the RPC row to the domain shape', () => {
    expect(ranking[0]).toEqual({
      universityId: 'uni-umcs',
      name: 'Uniwersytet Marii Curie-Skłodowskiej',
      shortName: 'UMCS',
      rank: 1,
      avgXp: 412,
      activeStudents: 38,
      isMine: false,
    });
  });
});

describe('selectPodiumWithMine', () => {
  it('returns the top three and my university when it is lower', () => {
    const { podium, mine } = selectPodiumWithMine([...ranking].reverse());
    expect(podium.map((row) => row.shortName)).toEqual(['UMCS', 'KUL', 'Uniwersytet Medyczny']);
    expect(mine?.shortName).toBe('Politechnika Lubelska');
  });

  it('does not repeat my university when it is on the podium', () => {
    const rows = ranking.map((row) => ({ ...row, isMine: row.rank === 2 }));
    expect(selectPodiumWithMine(rows).mine).toBeNull();
  });

  it('handles an empty ranking', () => {
    expect(selectPodiumWithMine([])).toEqual({ podium: [], mine: null });
  });
});

describe('myRankingNote', () => {
  it('says why the own university is missing, or nothing', () => {
    expect(myRankingNote({ universityId: null, status: null }, ranking)).toBe('noUniversity');
    expect(myRankingNote({ universityId: 'uni-umcs', status: 'pending' }, ranking)).toBe('pending');
    expect(myRankingNote({ universityId: 'uni-umcs', status: 'rejected' }, ranking)).toBe(
      'pending',
    );
    expect(myRankingNote({ universityId: 'uni-umcs', status: 'verified' }, ranking)).toBeNull();
    expect(myRankingNote({ universityId: 'uni-x', status: 'verified' }, ranking)).toBe('notRanked');
  });
});
