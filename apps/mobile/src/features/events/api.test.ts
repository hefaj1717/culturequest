import { toEventListItem } from './api';
import { buildMockEventRows } from './mock';

describe('toEventListItem', () => {
  it('maps a database row to the camelCase domain type', () => {
    const [row] = buildMockEventRows(new Date(2026, 11, 8, 18, 0));
    if (!row) throw new Error('mock rows are empty');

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
      imageUrl: row.image_url,
      imageBlurhash: row.image_blurhash,
      goingCount: row.going_count,
      venue: row.venue,
      organizer: row.organizer,
    });
  });

  it('leaves no snake_case keys behind', () => {
    const items = buildMockEventRows(new Date()).map(toEventListItem);
    const keys = items.flatMap((item) => Object.keys(item));
    expect(keys.filter((key) => key.includes('_'))).toEqual([]);
  });
});
