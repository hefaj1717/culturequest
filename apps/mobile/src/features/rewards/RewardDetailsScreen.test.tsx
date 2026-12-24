import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { RewardDetailsScreen } from './RewardDetailsScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
}));

const profileRow = {
  id: '10000000-0000-4000-8000-000000000001',
  first_name: 'Ola',
  last_name: 'Nowak',
  avatar_url: null,
  locale: 'pl',
  university_id: 'umcs',
  university_name: 'Uniwersytet Marii Curie-Skłodowskiej',
  membership_status: 'verified',
  total_xp: 240,
  tokens: 120,
  tokens_available: 120,
  level: 2,
  level_xp_start: 100,
  next_level_xp: 300,
};

const coffee = {
  id: 'coffee',
  title: 'Kawa filtrowana',
  description: 'Duża kawa z przelewu, na miejscu lub na wynos.',
  token_cost: 20,
  partner_id: 'cafe',
  partner_name: 'Kawiarnia Ratuszowa',
  partner_address: 'ul. Przykładowa 1 (adres testowy)',
  image_url: null,
  image_blurhash: null,
  available_from: null,
  available_until: null,
  available_days: null,
  available_start_time: null,
  available_end_time: null,
  redeem_cooldown_days: 7,
  open_now: true,
  stock_left: 50,
  cooldown_until: null,
  active_redemption_id: null,
  active_expires_at: null,
};

let rewardsResult: { data: unknown; error: unknown };

beforeEach(() => {
  resetMockSupabase();
  rewardsResult = { data: [coffee], error: null };
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'get_my_profile') return Promise.resolve({ data: [profileRow], error: null });
    if (name === 'my_rewards') return Promise.resolve(rewardsResult);
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

function calledRpcs(): string[] {
  return mockSupabase.rpc.mock.calls.map(([name]) => name as string);
}

describe('RewardDetailsScreen', () => {
  it('shows the partner, address, cost against the balance and conditions', async () => {
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);

    expect(await screen.findByText('Kawa filtrowana')).toBeOnTheScreen();
    // Once on the no-photo plate, once in the facts.
    expect(screen.getAllByText('Kawiarnia Ratuszowa')).toHaveLength(2);
    expect(screen.getByText('ul. Przykładowa 1 (adres testowy)')).toBeOnTheScreen();
    expect(screen.getByText('20 żetonów · masz 120')).toBeOnTheScreen();
    expect(screen.getByText('Raz na 7 dni')).toBeOnTheScreen();
    expect(
      screen.getByText('Kod działa 5 minut. Odbierz go dopiero przy kasie.'),
    ).toBeOnTheScreen();
  });

  it('shows no address line when the partner has none', async () => {
    rewardsResult = { data: [{ ...coffee, partner_address: null }], error: null };
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);
    expect(await screen.findByText('Kawa filtrowana')).toBeOnTheScreen();
    expect(screen.queryByText('ul. Przykładowa 1 (adres testowy)')).toBeNull();
  });

  it('"Odbierz" does not start a redemption yet (stage 7 task 3)', async () => {
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Odbierz' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Jeszcze nie gotowe',
      expect.any(String),
      expect.any(Array),
    );
    expect(calledRpcs()).not.toContain('redeem_reward_start');
  });

  it('an active code wins over every other state and offers "Pokaż kod"', async () => {
    rewardsResult = {
      data: [
        {
          ...coffee,
          active_redemption_id: 'h1',
          active_expires_at: '2026-12-24T12:05:00Z',
          stock_left: 0,
          cooldown_until: '2026-12-30T10:00:00Z',
          token_cost: 500,
          open_now: false,
        },
      ],
      error: null,
    };
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);

    expect(await screen.findByText('Masz aktywny kod. Pokaż go przy kasie.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Pokaż kod' }));
    expect(screen.queryByRole('button', { name: 'Odbierz' })).toBeNull();
    expect(calledRpcs()).not.toContain('redeem_reward_start');
  });

  it.each([
    ['out of stock', { stock_left: 0 }, 'Chwilowo brak. Zajrzyj później.'],
    ['too expensive', { token_cost: 150 }, 'Brakuje Ci 30 żetonów. Żetony dostajesz za check-iny.'],
    [
      'closed now',
      {
        open_now: false,
        available_days: [1, 2, 3, 4, 5],
        available_start_time: '08:00:00',
        available_end_time: '11:00:00',
      },
      'Do odebrania pon.–pt. 8:00–11:00.',
    ],
  ])('%s: one sentence, no button', async (_, overrides, sentence) => {
    rewardsResult = { data: [{ ...coffee, ...overrides }], error: null };
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);

    expect(await screen.findByText(sentence)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Odbierz' })).toBeNull();
  });

  it('offline: says claiming needs the internet instead of the button', async () => {
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);
    expect(await screen.findByRole('button', { name: 'Odbierz' })).toBeOnTheScreen();

    await act(() => onlineManager.setOnline(false));
    expect(screen.getByText('Odbiór nagrody wymaga internetu.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Odbierz' })).toBeNull();
  });

  it('offline without data: says so instead of loading forever', async () => {
    onlineManager.setOnline(false);
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);
    expect(
      await screen.findByText('Brak połączenia. Nagrody pokażemy, gdy wróci internet.'),
    ).toBeOnTheScreen();
  });

  it('a reward that is gone shows a message and a way back', async () => {
    rewardsResult = { data: [], error: null };
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);
    expect(await screen.findByText('Tej nagrody już nie ma w ofercie.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Wstecz' })).toBeOnTheScreen();
  });

  it('an error offers "Spróbuj ponownie" and recovers', async () => {
    rewardsResult = { data: null, error: new Error('network') };
    await renderWithProviders(<RewardDetailsScreen rewardId="coffee" />);

    const retry = await screen.findByRole('button', { name: 'Spróbuj ponownie' });
    rewardsResult = { data: [coffee], error: null };
    await fireEvent.press(retry);
    expect(await screen.findByText('Kawa filtrowana')).toBeOnTheScreen();
  });
});
