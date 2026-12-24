import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { fetchRanking, fetchUniversity } from './api';
import { LeaderboardScreen } from './LeaderboardScreen';
import { UniversityScreen } from './UniversityScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useFocusEffect: jest.fn(),
}));

const row = (id: string, rank: number, avg: number, active: number, mine = false) => ({
  university_id: id,
  name: `Uczelnia ${id}`,
  short_name: id.toUpperCase(),
  rank,
  avg_xp: avg,
  active_students: active,
  is_mine: mine,
});

let month: unknown[];
let year: unknown[];

beforeEach(() => {
  resetMockSupabase();
  month = [row('kul', 1, 171, 12), row('umcs', 2, 162, 14, true), row('pollub', 3, 130, 9)];
  year = [row('umcs', 1, 900, 30, true), row('kul', 2, 800, 25)];
  mockSupabase.rpc.mockImplementation((name: string, args: { p_period: string }) => {
    if (name === 'university_ranking') {
      return Promise.resolve({ data: args.p_period === 'month' ? month : year, error: null });
    }
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
  mockSupabase.tables.universities = {
    data: { id: 'up', name: 'Uniwersytet Przyrodniczy w Lublinie', short_name: 'UP' },
    error: null,
  };
  (router.push as jest.Mock).mockClear();
});

describe('api', () => {
  it('asks the ranking for a period and maps it', async () => {
    await expect(fetchRanking('year')).resolves.toEqual([
      {
        universityId: 'umcs',
        name: 'Uczelnia umcs',
        shortName: 'UMCS',
        rank: 1,
        avgXp: 900,
        activeStudents: 30,
        isMine: true,
      },
      expect.objectContaining({ universityId: 'kul' }),
    ]);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('university_ranking', { p_period: 'year' });
  });

  it('a university that does not exist is null', async () => {
    mockSupabase.tables.universities = { data: null, error: null };
    await expect(fetchUniversity('nope')).resolves.toBeNull();
  });
});

describe('LeaderboardScreen', () => {
  it('this month by default, the year on tap, rows open the university', async () => {
    await renderWithProviders(<LeaderboardScreen />);
    expect(await screen.findByLabelText('1. miejsce: Uczelnia kul, 171 XP')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('2. miejsce: Uczelnia umcs, 162 XP, Twoja uczelnia'),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Cały rok' }));
    expect(
      await screen.findByLabelText('1. miejsce: Uczelnia umcs, 900 XP, Twoja uczelnia'),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Uczelnia pollub/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('2. miejsce: Uczelnia kul, 800 XP'));
    expect(router.push).toHaveBeenCalledWith('/university/kul');
  });

  it('empty: says why, in one sentence', async () => {
    month = [];
    await renderWithProviders(<LeaderboardScreen />);
    expect(
      await screen.findByText(/W tym miesiącu żadna uczelnia nie ma jeszcze 5/),
    ).toBeOnTheScreen();
  });

  it('error: offers a retry', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: new Error('boom') });
    await renderWithProviders(<LeaderboardScreen />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });
});

describe('LeaderboardScreen: why my university is missing', () => {
  function asStudent(universityId: string | null, status: string | null) {
    mockSupabase.rpc.mockImplementation((name: string, args: { p_period: string }) => {
      if (name === 'university_ranking') {
        return Promise.resolve({ data: args.p_period === 'month' ? month : year, error: null });
      }
      if (name === 'get_my_profile') {
        return Promise.resolve({
          data: [
            {
              id: 'u1',
              first_name: 'Ola',
              last_name: null,
              avatar_url: null,
              locale: 'pl',
              university_id: universityId,
              university_name: universityId ? 'Uniwersytet Przyrodniczy w Lublinie' : null,
              membership_status: status,
              total_xp: 0,
              tokens: 0,
              tokens_available: 0,
              level: 1,
              level_xp_start: 0,
              next_level_xp: 100,
            },
          ],
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: new Error(name) });
    });
  }

  it('below the threshold: says when it appears, without a number', async () => {
    asStudent('up', 'verified');
    await renderWithProviders(<LeaderboardScreen />);
    expect(
      await screen.findByText(
        'Uniwersytet Przyrodniczy w Lublinie pojawi się w rankingu, gdy w tym miesiącu będzie miała co najmniej 5 aktywnych studentów.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/\b[0-4] aktywn/)).toBeNull();
  });

  it('student e-mail not confirmed: links to it', async () => {
    asStudent('umcs', 'pending');
    await renderWithProviders(<LeaderboardScreen />);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Potwierdź e-mail studencki' }),
    );
    expect(router.push).toHaveBeenCalledWith('/settings/student-email');
  });

  it('no university: links to the picker', async () => {
    asStudent(null, null);
    await renderWithProviders(<LeaderboardScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Wybierz uczelnię' }));
    expect(router.push).toHaveBeenCalledWith('/settings/university');
  });

  it('my university is ranked: no note', async () => {
    asStudent('umcs', 'verified');
    await renderWithProviders(<LeaderboardScreen />);
    expect(await screen.findByLabelText(/Uczelnia umcs, 162 XP, Twoja uczelnia/)).toBeOnTheScreen();
    expect(screen.queryByText(/pojawi się w rankingu/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Wybierz uczelnię' })).toBeNull();
  });
});

describe('UniversityScreen', () => {
  it('ranked: place, average and active students for the month and the year', async () => {
    mockSupabase.tables.universities = {
      data: { id: 'umcs', name: 'Uniwersytet Marii Curie-Skłodowskiej', short_name: 'UMCS' },
      error: null,
    };
    await renderWithProviders(<UniversityScreen universityId="umcs" />);
    expect(await screen.findByText('Uniwersytet Marii Curie-Skłodowskiej')).toBeOnTheScreen();
    expect(await screen.findByText('UMCS · Twoja uczelnia')).toBeOnTheScreen();
    expect(screen.getByText('2. miejsce')).toBeOnTheScreen();
    expect(screen.getByText('14 aktywnych studentów')).toBeOnTheScreen();
    expect(screen.getByText('1. miejsce')).toBeOnTheScreen();
    expect(screen.getByText('30 aktywnych studentów')).toBeOnTheScreen();
    // No podium history: there is no data for it.
    expect(screen.queryByText(/podium/i)).toBeNull();
  });

  it('below the threshold: not ranked, and no student count anywhere', async () => {
    await renderWithProviders(<UniversityScreen universityId="up" />);
    expect(await screen.findByText('Uniwersytet Przyrodniczy w Lublinie')).toBeOnTheScreen();
    expect(
      await screen.findByText(/W tym miesiącu uczelnia ma mniej niż 5 aktywnych studentów/),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/W tym roku uczelnia ma mniej niż 5 aktywnych studentów/),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/aktywn\w+ student\w*$/)).toBeNull();
    expect(screen.queryByText(/miejsce$/)).toBeNull();
  });

  it('unknown university: one sentence', async () => {
    mockSupabase.tables.universities = { data: null, error: null };
    await renderWithProviders(<UniversityScreen universityId="nope" />);
    expect(await screen.findByText('Nie znamy takiej uczelni.')).toBeOnTheScreen();
  });
});
