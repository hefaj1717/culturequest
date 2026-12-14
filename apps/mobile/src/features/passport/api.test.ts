import { toCheckInHistoryItem, toPassportStamp } from './api';

describe('passport mapping', () => {
  it('maps a my_passport() row to a stamp keyed by venue', () => {
    expect(
      toPassportStamp({
        venue_id: 'v1',
        venue_name: 'Teatr NN',
        short_name: 'Teatr NN',
        collected_at: null,
      }),
    ).toEqual({ id: 'v1', venueName: 'Teatr NN', shortName: 'Teatr NN', collectedAt: null });
  });

  it('maps a check-in with and without an event', () => {
    const base = {
      id: 'c1',
      xp_earned: 50,
      created_at: '2026-12-01T18:00:00Z',
      venue: { name: 'CSK' },
    };
    expect(toCheckInHistoryItem({ ...base, event: { title: 'Koncert' } })).toEqual({
      id: 'c1',
      eventTitle: 'Koncert',
      venueName: 'CSK',
      xpEarned: 50,
      createdAt: '2026-12-01T18:00:00Z',
    });
    expect(toCheckInHistoryItem({ ...base, event: null }).eventTitle).toBeNull();
  });
});
