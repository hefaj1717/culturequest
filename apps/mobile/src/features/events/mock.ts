import type { EventDetailsRow } from './api';

const HOUR = 60 * 60 * 1000;

interface MockVenue {
  id: string;
  name: string;
  short_name: string;
  address: string | null;
  /** Approximate, good enough for the map in development. */
  latitude: number;
  longitude: number;
}

interface MockOrganizer {
  id: string;
  name: string;
}

const venues = {
  csk: {
    id: 'venue-csk',
    name: 'Centrum Spotkań Kultur',
    short_name: 'CSK',
    address: 'Plac Teatralny 1',
    latitude: 51.2468,
    longitude: 22.5525,
  },
  teatrNN: {
    id: 'venue-teatr-nn',
    name: 'Teatr NN',
    short_name: 'Teatr NN',
    address: 'ul. Grodzka 21',
    latitude: 51.2497,
    longitude: 22.5704,
  },
  zamek: {
    id: 'venue-zamek',
    name: 'Zamek Lubelski',
    short_name: 'Zamek',
    address: 'ul. Zamkowa 9',
    latitude: 51.2508,
    longitude: 22.5726,
  },
  labirynt: {
    id: 'venue-labirynt',
    name: 'Galeria Labirynt',
    short_name: 'Labirynt',
    address: 'ul. Popiełuszki 5',
    latitude: 51.2381,
    longitude: 22.5458,
  },
  chatka: {
    id: 'venue-chatka',
    name: 'Chatka Żaka',
    short_name: 'Chatka Żaka',
    address: 'ul. Radziszewskiego 16',
    latitude: 51.2459,
    longitude: 22.542,
  },
  graffiti: {
    id: 'venue-graffiti',
    name: 'Klub Studencki Graffiti',
    short_name: 'Graffiti',
    address: null,
    latitude: 51.2443,
    longitude: 22.541,
  },
} satisfies Record<string, MockVenue>;

const organizers = {
  csk: { id: 'org-csk', name: 'Centrum Spotkań Kultur' },
  bramaGrodzka: { id: 'org-brama-grodzka', name: 'Ośrodek „Brama Grodzka – Teatr NN”' },
  muzeum: { id: 'org-muzeum', name: 'Muzeum Narodowe w Lublinie' },
  labirynt: { id: 'org-labirynt', name: 'Galeria Labirynt' },
  chatka: { id: 'org-chatka', name: 'ACK UMCS Chatka Żaka' },
  graffiti: { id: 'org-graffiti', name: 'Klub Studencki Graffiti' },
} satisfies Record<string, MockOrganizer>;

/** Round to a quarter hour so mock times read like real ones (19:00, 19:15). */
function at(now: Date, hoursFromNow: number): string {
  const quarter = 15 * 60 * 1000;
  return new Date(
    Math.round((now.getTime() + hoursFromNow * HOUR) / quarter) * quarter,
  ).toISOString();
}

interface Draft {
  id: string;
  title: string;
  category: EventDetailsRow['category'];
  startsIn: number;
  durationHours: number;
  is_free: boolean;
  price_pln: number | null;
  languages: string[];
  xp_reward: number;
  going_count: number;
  venue: MockVenue;
  organizer: MockOrganizer;
  description?: string;
}

const drafts: Draft[] = [
  {
    id: 'event-klezmer-csk',
    title: 'Koncert muzyki klezmerskiej',
    category: 'music',
    description:
      'Zespół z Lublina gra melodie, które przez wieki brzmiały na ulicach Starego Miasta. ' +
      'Po koncercie krótka rozmowa o historii muzyki klezmerskiej w regionie.',
    startsIn: -1,
    durationHours: 2.5,
    is_free: false,
    price_pln: 25,
    languages: [],
    xp_reward: 50,
    going_count: 34,
    venue: venues.csk,
    organizer: organizers.csk,
  },
  {
    id: 'event-fotografie-zamek',
    title: 'Wystawa „Lublin nocą” – fotografie',
    category: 'exhibition',
    startsIn: -0.5,
    durationHours: 3.5,
    is_free: true,
    price_pln: null,
    languages: ['pl', 'en'],
    xp_reward: 30,
    going_count: 26,
    venue: venues.zamek,
    organizer: organizers.muzeum,
  },
  {
    id: 'event-spacer-teatr-nn',
    title: 'Spacer: Lublin wielu kultur',
    category: 'walk',
    description:
      'Półtorej godziny pieszo od Bramy Grodzkiej przez Podzamcze. Przewodnik opowiada o ' +
      'żydowskim, polskim i ruskim Lublinie. Zbiórka przy wejściu do Teatru NN.',
    startsIn: 2,
    durationHours: 1.5,
    is_free: true,
    price_pln: null,
    languages: ['pl', 'en'],
    xp_reward: 40,
    going_count: 18,
    venue: venues.teatrNN,
    organizer: organizers.bramaGrodzka,
  },
  {
    id: 'event-standup-graffiti',
    title: 'Studencki stand-up',
    category: 'theatre',
    startsIn: 3,
    durationHours: 2,
    is_free: false,
    price_pln: 15,
    languages: ['pl'],
    xp_reward: 30,
    going_count: 52,
    venue: venues.graffiti,
    organizer: organizers.graffiti,
  },
  {
    id: 'event-kino-chatka',
    title: 'Kino polskie lat 60. – pokaz i rozmowa',
    category: 'film',
    startsIn: 25,
    durationHours: 2.5,
    is_free: false,
    price_pln: 12,
    languages: ['pl'],
    xp_reward: 50,
    going_count: 21,
    venue: venues.chatka,
    organizer: organizers.chatka,
  },
  {
    id: 'event-wystawa-labirynt',
    title: 'Wystawa „Miasto w ruchu” – oprowadzanie',
    category: 'exhibition',
    startsIn: 27,
    durationHours: 1,
    is_free: true,
    price_pln: null,
    languages: ['pl', 'en'],
    xp_reward: 30,
    going_count: 12,
    venue: venues.labirynt,
    organizer: organizers.labirynt,
  },
  {
    id: 'event-sitodruk-csk',
    title: 'Warsztaty sitodruku',
    category: 'workshop',
    startsIn: 49,
    durationHours: 3,
    is_free: false,
    price_pln: 30,
    languages: ['pl'],
    xp_reward: 60,
    going_count: 9,
    venue: venues.csk,
    organizer: organizers.csk,
  },
  {
    id: 'event-noc-zamek',
    title: 'Wieczór w Kaplicy Trójcy Świętej',
    category: 'exhibition',
    startsIn: 74,
    durationHours: 3,
    is_free: true,
    price_pln: null,
    languages: ['pl', 'en'],
    xp_reward: 50,
    going_count: 67,
    venue: venues.zamek,
    organizer: organizers.muzeum,
  },
  {
    id: 'event-czytanie-teatr-nn',
    title: 'Czytanie dramatu przy Bramie Grodzkiej',
    category: 'theatre',
    startsIn: 98,
    durationHours: 1.5,
    is_free: true,
    price_pln: null,
    languages: ['pl'],
    xp_reward: 40,
    going_count: 1,
    venue: venues.teatrNN,
    organizer: organizers.bramaGrodzka,
  },
];

/**
 * Rows relative to `now`, so "Teraz" (two live events) and "Dziś" always have something
 * during development. Snake_case like the database; `api.ts` maps them to domain types.
 */
export function buildMockEventRows(now: Date): EventDetailsRow[] {
  return drafts.map(({ startsIn, durationHours, venue, organizer, description, ...event }) => ({
    ...event,
    description: description ?? null,
    starts_at: at(now, startsIn),
    ends_at: at(now, startsIn + durationHours),
    token_reward: 5,
    // No photos yet – the UI shows the calm plate with the venue name.
    image_url: null,
    image_blurhash: null,
    venue_id: venue.id,
    venue_name: venue.name,
    venue_short_name: venue.short_name,
    venue_address: venue.address,
    venue_latitude: venue.latitude,
    venue_longitude: venue.longitude,
    organization_id: organizer.id,
    organization_name: organizer.name,
    is_going: false,
    has_checked_in: false,
  }));
}
