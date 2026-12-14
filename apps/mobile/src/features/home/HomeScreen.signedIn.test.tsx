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
    if (name === 'search_events') {
      return Promise.resolve({ data: buildMockEventRows(new Date()), error: null });
    }
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
  mockSupabase.tables.user_notifications = { data: null, error: null, count: 0 };
});

describe('HomeScreen for a signed-in account', () => {
  it('greets with the real name and hides sections that are still mocks', async () => {
    await renderWithProviders(<HomeScreen />);

    expect(await screen.findByText(/, Ola$/)).toBeOnTheScreen();
    expect(await screen.findByText('Koncert muzyki klezmerskiej')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Powiadomienia' })).toBeOnTheScreen();
    // Quests (stage 6) and the ranking (stage 7) are not on the server yet.
    expect(screen.queryByText('Twój aktywny quest')).toBeNull();
    expect(screen.queryByText('Uczelnie w tym miesiącu')).toBeNull();
    expect(screen.queryByText(/Tomek/)).toBeNull();
  });
});
