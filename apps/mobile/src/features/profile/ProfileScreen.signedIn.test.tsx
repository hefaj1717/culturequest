import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { ProfileScreen } from './ProfileScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn() },
  useFocusEffect: jest.fn(),
}));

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

let rewardRows: unknown[] = [];

const rewardRow = {
  description: null,
  partner_id: '30000000-0000-4000-8000-000000000003',
  partner_name: 'Kawiarnia Ratuszowa',
  partner_address: null,
  image_url: null,
  image_blurhash: null,
  available_from: null,
  available_until: null,
  available_days: null,
  available_start_time: null,
  available_end_time: null,
  redeem_cooldown_days: 7,
  open_now: true,
  stock_left: null,
  cooldown_until: null,
  active_redemption_id: null,
  active_expires_at: null,
};

beforeEach(() => {
  resetMockSupabase();
  rewardRows = [];
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'get_my_profile') return Promise.resolve({ data: [olaRow], error: null });
    if (name === 'my_rewards') return Promise.resolve({ data: rewardRows, error: null });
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
    expect(
      await screen.findByText(
        'Kawiarnie partnerskie dopiero dołączają. Nagrody pojawią się tu wkrótce.',
      ),
    ).toBeOnTheScreen();
    // Never the made-up rewards of the dev bypass.
    expect(screen.queryByText('Espresso albo herbata')).toBeNull();
  });

  it('lists real rewards: claimable first, the rest say what is missing', async () => {
    rewardRows = [
      { ...rewardRow, id: 'big', title: 'Kawa i ciasto dla dwóch osób', token_cost: 150 },
      { ...rewardRow, id: 'coffee', title: 'Kawa filtrowana', token_cost: 20 },
    ];
    await renderWithProviders(<ProfileScreen />);

    const coffee = await screen.findByText('Kawa filtrowana');
    const big = screen.getByText('Kawa i ciasto dla dwóch osób');
    expect(screen.getByText('Kawiarnia Ratuszowa · 20 żetonów')).toBeOnTheScreen();
    expect(screen.getByText('Możesz odebrać teraz')).toBeOnTheScreen();
    expect(screen.getByText('Brakuje 105 żetonów')).toBeOnTheScreen();
    const texts = screen.getAllByText(/^Kawa/).map((node) => node.props.children);
    expect(texts.indexOf(coffee.props.children)).toBeLessThan(texts.indexOf(big.props.children));
  });

  it('a student does not see "Potwierdzanie odbiorów"', async () => {
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    mockSupabase.tables.user_roles = { data: [{ role: 'student' }], error: null };
    await renderWithProviders(<ProfileScreen />);
    expect(await screen.findByText('Ola Nowak')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Potwierdzanie odbiorów' })).toBeNull();
  });

  it('a partner sees "Potwierdzanie odbiorów"', async () => {
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    mockSupabase.tables.user_roles = { data: [{ role: 'partner' }], error: null };
    await renderWithProviders(<ProfileScreen />);
    expect(await screen.findByRole('button', { name: 'Potwierdzanie odbiorów' })).toBeOnTheScreen();
  });

  it('opens the settings; sign-out has moved there', async () => {
    await renderWithProviders(<ProfileScreen />);
    expect(await screen.findByText('Ola Nowak')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Wyloguj się' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ustawienia' }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });
});
