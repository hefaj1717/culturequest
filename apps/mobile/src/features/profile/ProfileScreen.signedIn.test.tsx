import { screen } from '@testing-library/react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { ProfileScreen } from './ProfileScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

const olaRow = {
  id: '10000000-0000-4000-8000-000000000001',
  first_name: 'Ola',
  last_name: 'Nowak',
  avatar_url: null,
  locale: 'pl',
  university_id: 'umcs',
  university_name: 'Uniwersytet Marii Curie-Skłodowskiej',
  membership_status: 'verified',
  total_xp: 240,
  tokens: 45,
  tokens_available: 45,
  level: 2,
  level_xp_start: 100,
  next_level_xp: 300,
};

beforeEach(() => {
  resetMockSupabase();
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'get_my_profile') return Promise.resolve({ data: [olaRow], error: null });
    if (name === 'my_passport') {
      return Promise.resolve({
        data: [
          { venue_id: 'v1', venue_name: 'Teatr NN', short_name: 'Teatr NN', collected_at: null },
        ],
        error: null,
      });
    }
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
  mockSupabase.tables.check_ins = { data: [], error: null };
});

describe('ProfileScreen for a signed-in account', () => {
  it('shows the real name, level, XP and tokens and no mock sections', async () => {
    await renderWithProviders(<ProfileScreen />);

    expect(await screen.findByText('Ola Nowak')).toBeOnTheScreen();
    expect(screen.getByText('Poziom 2 · Bywalec')).toBeOnTheScreen();
    expect(screen.getByText('Uniwersytet Marii Curie-Skłodowskiej')).toBeOnTheScreen();
    expect(screen.getByLabelText('240 XP')).toBeOnTheScreen();
    expect(screen.getByText('45 żetonów do wydania')).toBeOnTheScreen();
    expect(
      await screen.findByText('Pierwszą pieczątkę dostaniesz po check-inie na wydarzeniu.'),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('Tu zobaczysz wydarzenia, na których zrobisz check-in.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Tomek Wiśniewski')).toBeNull();
    // Rewards are mocks until stage 7: hidden for a real account.
    expect(screen.queryByText('Możesz odebrać teraz')).toBeNull();
  });
});
