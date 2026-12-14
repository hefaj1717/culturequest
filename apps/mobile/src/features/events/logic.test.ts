import { toEventListItem } from './api';
import { buildMockEventRows } from './mock';
import {
  activeFilterCount,
  filterEvents,
  groupByDay,
  HOME_UPCOMING_LIMIT,
  homeSearchParams,
  isLive,
  matchesQuery,
  NO_FILTERS,
  normalizeForSearch,
  selectHomeEvents,
  toSearchParams,
  todayRange,
  weekendRange,
  type EventFilters,
} from './logic';
import type { EventListItem } from './types';

const now = new Date(2026, 11, 8, 18, 0); // Tuesday 18:00
const events = buildMockEventRows(now).map(toEventListItem);
const byId = (id: string) => events.find((event) => event.id === id) as EventListItem;

function event(overrides: Partial<EventListItem>): EventListItem {
  return { ...byId('event-spacer-teatr-nn'), ...overrides };
}

describe('mock events', () => {
  it('cover the six pilot venues and have two live events', () => {
    const venues = new Set(events.map((item) => item.venue.name));
    expect(venues).toEqual(
      new Set([
        'Centrum Spotkań Kultur',
        'Teatr NN',
        'Zamek Lubelski',
        'Galeria Labirynt',
        'Chatka Żaka',
        'Klub Studencki Graffiti',
      ]),
    );
    expect(events.filter((item) => isLive(item, now))).toHaveLength(2);
  });
});

describe('isLive', () => {
  it('is live from the start until just before the end', () => {
    const item = event({ startsAt: '2026-12-08T17:00:00Z', endsAt: '2026-12-08T18:00:00Z' });
    expect(isLive(item, new Date('2026-12-08T17:00:00Z'))).toBe(true);
    expect(isLive(item, new Date('2026-12-08T18:00:00Z'))).toBe(false);
    expect(isLive(item, new Date('2026-12-08T16:59:00Z'))).toBe(false);
  });
});

describe('selectHomeEvents', () => {
  it('splits live events from the next ones today and tomorrow', () => {
    const { live, upcoming } = selectHomeEvents(events, now);
    expect(live.map((item) => item.id)).toEqual(['event-klezmer-csk', 'event-fotografie-zamek']);
    expect(upcoming.map((item) => item.id)).toEqual([
      'event-spacer-teatr-nn',
      'event-standup-graffiti',
      'event-kino-chatka',
      'event-wystawa-labirynt',
    ]);
  });

  it('shows at most five upcoming events', () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      event({
        id: `e${i}`,
        startsAt: new Date(2026, 11, 8, 19, i).toISOString(),
        endsAt: new Date(2026, 11, 8, 21).toISOString(),
      }),
    );
    expect(selectHomeEvents(many, now).upcoming).toHaveLength(HOME_UPCOMING_LIMIT);
  });

  it('drops events that have ended', () => {
    const ended = event({
      startsAt: new Date(2026, 11, 8, 10).toISOString(),
      endsAt: new Date(2026, 11, 8, 12).toISOString(),
    });
    expect(selectHomeEvents([ended], now)).toEqual({ live: [], upcoming: [] });
  });
});

describe('groupByDay', () => {
  it('groups by calendar day in start order, live events under today', () => {
    const sections = groupByDay(events, now);
    expect(sections.map((section) => section.key)).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
    expect(sections[0]?.events[0]?.id).toBe('event-klezmer-csk');
  });

  it('lists an event that started yesterday and is still on under today', () => {
    const overnight = event({
      startsAt: new Date(2026, 11, 7, 22).toISOString(),
      endsAt: new Date(2026, 11, 8, 20).toISOString(),
    });
    expect(groupByDay([overnight], now)[0]?.key).toBe('2026-12-08');
  });
});

describe('search', () => {
  it('ignores case and Polish diacritics', () => {
    expect(normalizeForSearch('Chatka ŻAKA, Łódź')).toBe('chatka zaka, lodz');
  });

  it('matches title, venue and organizer', () => {
    const kino = byId('event-kino-chatka');
    expect(matchesQuery(kino, 'kino')).toBe(true);
    expect(matchesQuery(kino, 'zaka')).toBe(true);
    expect(matchesQuery(kino, 'ack umcs')).toBe(true);
    expect(matchesQuery(kino, 'labirynt')).toBe(false);
    expect(matchesQuery(kino, '  ')).toBe(true);
  });
});

describe('toSearchParams', () => {
  const local = (d: number, h = 0) => new Date(2026, 11, d, h).toISOString();

  it('sends nothing to narrow by with no filters', () => {
    expect(toSearchParams(NO_FILTERS, '  ', now)).toEqual({
      query: '',
      categories: [],
      freeOnly: false,
      language: null,
      from: null,
      to: null,
      limit: 20,
    });
  });

  it('"Dziś" is midnight to midnight, so the params stay the same all day', () => {
    expect(todayRange(now)).toEqual({ from: new Date(2026, 11, 8), to: new Date(2026, 11, 9) });
    const later = new Date(2026, 11, 8, 23, 59);
    const today: EventFilters = { ...NO_FILTERS, when: 'today' };
    expect(toSearchParams(today, '', later)).toEqual(toSearchParams(today, '', now));
  });

  it('"Ten weekend" is the coming Saturday and Sunday, or what is left of it', () => {
    expect(weekendRange(now)).toEqual({ from: new Date(2026, 11, 12), to: new Date(2026, 11, 14) });
    expect(weekendRange(new Date(2026, 11, 12, 9))).toEqual({
      from: new Date(2026, 11, 12),
      to: new Date(2026, 11, 14),
    });
    expect(weekendRange(new Date(2026, 11, 13, 9))).toEqual({
      from: new Date(2026, 11, 13),
      to: new Date(2026, 11, 14),
    });
  });

  it('maps chips to server params; categories sorted so the cache key is stable', () => {
    const filters: EventFilters = {
      when: 'weekend',
      free: true,
      english: true,
      categories: ['walk', 'film'],
    };
    expect(toSearchParams(filters, ' kino ', now)).toEqual({
      query: 'kino',
      categories: ['film', 'walk'],
      freeOnly: true,
      language: 'en',
      from: local(12),
      to: local(14),
      limit: 20,
    });
  });

  it('Home asks for today and tomorrow', () => {
    expect(homeSearchParams(now).to).toBe(local(10));
  });
});

describe('filterEvents (mock data only; real accounts filter on the server)', () => {
  const ids = (list: EventListItem[]) => list.map((item) => item.id);
  const params = (filters: Partial<EventFilters>, query = '') =>
    toSearchParams({ ...NO_FILTERS, ...filters }, query, now);

  it('returns everything with no filters', () => {
    expect(filterEvents(events, params({}), now)).toHaveLength(events.length);
  });

  it('"Dziś" keeps live and later-today events', () => {
    expect(ids(filterEvents(events, params({ when: 'today' }), now))).toEqual([
      'event-klezmer-csk',
      'event-fotografie-zamek',
      'event-spacer-teatr-nn',
      'event-standup-graffiti',
    ]);
  });

  it('"Ten weekend" keeps the weekend events', () => {
    expect(ids(filterEvents(events, params({ when: 'weekend' }), now))).toEqual([
      'event-czytanie-teatr-nn',
    ]);
  });

  it('combines free, English and categories with the search query', () => {
    const free = filterEvents(events, params({ free: true }), now);
    expect(free.every((item) => item.isFree)).toBe(true);

    const english = filterEvents(events, params({ english: true }), now);
    expect(english.every((item) => item.languages.includes('en'))).toBe(true);

    const filters = { free: true, categories: ['exhibition' as const] };
    expect(ids(filterEvents(events, params(filters, 'zamek'), now))).toEqual([
      'event-fotografie-zamek',
      'event-noc-zamek',
    ]);
    expect(activeFilterCount({ ...NO_FILTERS, ...filters })).toBe(2);
  });
});
