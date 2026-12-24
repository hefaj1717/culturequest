import { screen } from '@testing-library/react-native';

import { buildMockEventRows } from '@/features/events/mock';
import { mockProfileRow } from '@/features/profile/mock';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { HomeScreen } from './HomeScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

beforeEach(() => {
  resetMockSupabase();
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'get_my_profile') {
      return Promise.resolve({ data: [{ ...mockProfileRow, first_name: 'Ola' }], error: null });
    }
    if (name === 'university_ranking') {
      return Promise.resolve({
        data: [
          {
            university_id: 'kul',
            name: 'Katolicki Uniwersytet Lubelski Jana Pawła II',
            short_name: 'KUL',
            rank: 1,
            avg_xp: 171,
            active_students: 12,
            is_mine: true,
          },
        ],
        error: null,
      });
    }
    if (name === 'search_events') {
      return Promise.resolve({ data: buildMockEventRows(new Date()), error: null });
    }
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
  mockSupabase.tables.user_notifications = { data: null, error: null, count: 0 };
});

describe('HomeScreen for a signed-in account', () => {
  it('greets with the real name, shows the real ranking and hides the quests', async () => {
    await renderWithProviders(<HomeScreen />);

    expect(await screen.findByText(/, Ola$/)).toBeOnTheScreen();
    expect(await screen.findByText('Koncert muzyki klezmerskiej')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Powiadomienia' })).toBeOnTheScreen();
    // Quests (stage 6) are not on the server yet; the ranking comes from university_ranking.
    expect(screen.queryByText('Twój aktywny quest')).toBeNull();
    expect(screen.getByText('Uczelnie w tym miesiącu')).toBeOnTheScreen();
    expect(
      await screen.findByLabelText(
        '1. miejsce: Katolicki Uniwersytet Lubelski Jana Pawła II, 171 XP, Twoja uczelnia',
      ),
    ).toBeOnTheScreen();
    // Never the made-up universities of the dev bypass.
    expect(screen.queryByText('Uniwersytet Medyczny')).toBeNull();
    expect(screen.queryByText(/Tomek/)).toBeNull();
  });
});
