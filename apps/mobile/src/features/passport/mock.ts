import type { CheckInHistoryRow, PassportStampRow } from './api';

export const mockStampRows: PassportStampRow[] = [
  {
    id: 'stamp-csk',
    venue_name: 'Centrum Spotkań Kultur',
    short_name: 'CSK',
    collected_at: '2026-11-28T19:10:00Z',
  },
  {
    id: 'stamp-teatr-nn',
    venue_name: 'Teatr NN',
    short_name: 'Teatr NN',
    collected_at: '2026-11-21T17:05:00Z',
  },
  {
    id: 'stamp-zamek',
    venue_name: 'Zamek Lubelski',
    short_name: 'Zamek',
    collected_at: '2026-11-14T16:40:00Z',
  },
  {
    id: 'stamp-labirynt',
    venue_name: 'Galeria Labirynt',
    short_name: 'Labirynt',
    collected_at: '2026-11-07T18:20:00Z',
  },
  {
    id: 'stamp-chatka',
    venue_name: 'Chatka Żaka',
    short_name: 'Chatka Żaka',
    collected_at: '2026-10-30T20:00:00Z',
  },
  {
    id: 'stamp-brama',
    venue_name: 'Brama Krakowska',
    short_name: 'Brama Krakowska',
    collected_at: '2026-10-18T12:30:00Z',
  },
  {
    id: 'stamp-graffiti',
    venue_name: 'Klub Studencki Graffiti',
    short_name: 'Graffiti',
    collected_at: null,
  },
  {
    id: 'stamp-filharmonia',
    venue_name: 'Filharmonia Lubelska',
    short_name: 'Filharmonia',
    collected_at: null,
  },
  {
    id: 'stamp-teatr-stary',
    venue_name: 'Teatr Stary',
    short_name: 'Teatr Stary',
    collected_at: null,
  },
];

export const mockCheckInHistoryRows: CheckInHistoryRow[] = [
  {
    id: 'ci-6',
    event_title: 'Wieczór z poezją Józefa Czechowicza',
    venue_name: 'Centrum Spotkań Kultur',
    xp_earned: 50,
    created_at: '2026-11-28T19:10:00Z',
  },
  {
    id: 'ci-5',
    event_title: 'Misterium Światła i Ciemności',
    venue_name: 'Teatr NN',
    xp_earned: 40,
    created_at: '2026-11-21T17:05:00Z',
  },
  {
    id: 'ci-4',
    event_title: 'Oprowadzanie po Kaplicy Trójcy Świętej',
    venue_name: 'Zamek Lubelski',
    xp_earned: 50,
    created_at: '2026-11-14T16:40:00Z',
  },
  {
    id: 'ci-3',
    event_title: 'Wernisaż: nowe nabytki',
    venue_name: 'Galeria Labirynt',
    xp_earned: 30,
    created_at: '2026-11-07T18:20:00Z',
  },
  {
    id: 'ci-2',
    event_title: 'Przegląd piosenki studenckiej',
    venue_name: 'Chatka Żaka',
    xp_earned: 50,
    created_at: '2026-10-30T20:00:00Z',
  },
  {
    id: 'ci-1',
    event_title: 'Historia Lublina w Bramie Krakowskiej',
    venue_name: 'Brama Krakowska',
    xp_earned: 30,
    created_at: '2026-10-18T12:30:00Z',
  },
];
