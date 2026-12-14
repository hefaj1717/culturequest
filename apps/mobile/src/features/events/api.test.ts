import { toEventDetails, toEventListItem } from './api';
import { buildMockEventRows } from './mock';

describe('event mapping', () => {
  const [row] = buildMockEventRows(new Date(2026, 11, 8, 18, 0));
  if (!row) throw new Error('mock rows are empty');

  it('maps a search_events() row to the camelCase domain type', () => {
    expect(toEventListItem(row)).toEqual({
      id: row.id,
      title: row.title,
      category: row.category,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      isFree: row.is_free,
      pricePln: row.price_pln,
      languages: row.languages,
      xpReward: row.xp_reward,
      tokenReward: row.token_reward,
      imageUrl: row.image_url,
      imageBlurhash: row.image_blurhash,
      goingCount: row.going_count,
      venue: {
        id: row.venue_id,
        name: row.venue_name,
        shortName: row.venue_short_name,
        address: row.venue_address,
        latitude: row.venue_latitude,
        longitude: row.venue_longitude,
      },
      organizer: { id: row.organization_id, name: row.organization_name },
      isGoing: row.is_going,
    });
  });

  it('keeps check-in state out of list items (they are cached on disk)', () => {
    expect(toEventListItem(row)).not.toHaveProperty('hasCheckedIn');
  });

  it('adds the description and check-in state for details', () => {
    const details = toEventDetails({ ...row, has_checked_in: true });
    expect(details.description).toBe(row.description);
    expect(details.hasCheckedIn).toBe(true);
  });

  it('leaves no snake_case keys behind', () => {
    const items = buildMockEventRows(new Date()).map(toEventDetails);
    const keys = items.flatMap((item) => [...Object.keys(item), ...Object.keys(item.venue)]);
    expect(keys.filter((key) => key.includes('_'))).toEqual([]);
  });
});
