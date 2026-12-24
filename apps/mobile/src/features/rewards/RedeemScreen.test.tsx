import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { RedeemScreen } from './RedeemScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const T0 = new Date('2026-12-24T12:00:00Z').getTime();
const CODE = '048213';

function started(overrides: Record<string, unknown> = {}) {
  return {
    success: true,
    duplicate: false,
    redemption_id: 'h1',
    code: CODE,
    // The server clock is one hour ahead of the phone: the countdown must not care.
    server_now: '2026-12-24T13:00:00+00:00',
    expires_at: '2026-12-24T13:05:00+00:00',
    token_cost: 20,
    reward_title: 'Kawa filtrowana',
    ...overrides,
  };
}

function statusRow(status: string, serverNow: string) {
  return [
    {
      id: 'h1',
      reward_id: 'coffee',
      reward_title: 'Kawa filtrowana',
      status,
      token_cost: 20,
      expires_at: '2026-12-24T13:05:00+00:00',
      confirmed_at: null,
      server_now: serverNow,
    },
  ];
}

let serverStatus: string;
let statusFails: boolean;

function serverClock(): string {
  return new Date(Date.now() + 3600_000).toISOString();
}

function calls(name: string): number {
  return mockSupabase.rpc.mock.calls.filter(([called]) => called === name).length;
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
  resetMockSupabase();
  serverStatus = 'pending';
  statusFails = false;
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'redeem_reward_start') return Promise.resolve({ data: started(), error: null });
    if (name === 'my_redemption') {
      if (statusFails) {
        return Promise.resolve({
          data: null,
          error: { message: 'TypeError: Network request failed' },
        });
      }
      return Promise.resolve({ data: statusRow(serverStatus, serverClock()), error: null });
    }
    if (name === 'redeem_reward_cancel') {
      return Promise.resolve({ data: { success: true, status: 'cancelled' }, error: null });
    }
    return Promise.resolve({ data: [], error: null });
  });
  (router.back as jest.Mock).mockClear();
});

afterEach(() => jest.useRealTimers());

async function open() {
  await renderWithProviders(<RedeemScreen rewardId="coffee" />);
  await act(() => jest.advanceTimersByTimeAsync(0));
}

describe('RedeemScreen', () => {
  it('shows the QR code, the digits for screen readers and 5:00 on the server clock', async () => {
    await open();

    expect(screen.getByText('Kawa filtrowana')).toBeOnTheScreen();
    expect(screen.getByLabelText('Kod QR odbioru nagrody')).toBeOnTheScreen();
    expect(screen.getByLabelText('Kod odbioru: 0 4 8 2 1 3')).toBeOnTheScreen();
    expect(screen.getByText('Kod ważny jeszcze 5:00')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(61_000));
    expect(screen.getByText('Kod ważny jeszcze 3:59')).toBeOnTheScreen();
  });

  it('asks for the status every 3 s and stops once the barista confirmed', async () => {
    await open();
    const first = calls('my_redemption');
    await act(() => jest.advanceTimersByTimeAsync(9_000));
    expect(calls('my_redemption')).toBeGreaterThanOrEqual(first + 3);

    serverStatus = 'confirmed';
    await act(() => jest.advanceTimersByTimeAsync(3_000));
    expect(screen.getByText('Odebrane ✓')).toBeOnTheScreen();
    expect(screen.getByText('Kawa filtrowana. Wydano 20 żetonów.')).toBeOnTheScreen();

    const afterConfirm = calls('my_redemption');
    await act(() => jest.advanceTimersByTimeAsync(15_000));
    expect(calls('my_redemption')).toBe(afterConfirm);
  });

  it('at zero checks once more, then says "Kod wygasł"; a new code only on tap', async () => {
    await open();
    // Polls see "pending" until 4:59 has passed; then the server reports the code expired.
    await act(() => jest.advanceTimersByTimeAsync(299_000));
    const before = calls('my_redemption');
    serverStatus = 'expired';
    await act(() => jest.advanceTimersByTimeAsync(2_000));

    expect(calls('my_redemption')).toBeGreaterThan(before);
    expect(screen.getByText('Kod wygasł')).toBeOnTheScreen();
    expect(calls('redeem_reward_start')).toBe(1);

    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(calls('redeem_reward_start')).toBe(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Wygeneruj nowy' }));
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(calls('redeem_reward_start')).toBe(2);
  });

  it('a confirmation in the last second wins over "Kod wygasł"', async () => {
    await open();
    await act(() => jest.advanceTimersByTimeAsync(299_000));
    serverStatus = 'confirmed';
    await act(() => jest.advanceTimersByTimeAsync(2_000));
    expect(screen.getByText('Odebrane ✓')).toBeOnTheScreen();
    expect(screen.queryByText('Kod wygasł')).toBeNull();
  });

  it('closing keeps the code; only "Anuluj kod" cancels', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Zamknij' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(calls('redeem_reward_cancel')).toBe(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Anuluj kod' }));
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(mockSupabase.rpc).toHaveBeenCalledWith('redeem_reward_cancel', {
      p_redemption_id: 'h1',
    });
    expect(router.back).toHaveBeenCalledTimes(2);
  });

  it('cancel answered "already_confirmed" shows "Odebrane ✓"', async () => {
    mockSupabase.rpc.mockImplementation((name: string) => {
      if (name === 'redeem_reward_start') return Promise.resolve({ data: started(), error: null });
      if (name === 'redeem_reward_cancel') {
        return Promise.resolve({
          data: { success: false, error: 'already_confirmed' },
          error: null,
        });
      }
      return Promise.resolve({ data: statusRow('pending', serverClock()), error: null });
    });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Anuluj kod' }));
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(screen.getByText('Odebrane ✓')).toBeOnTheScreen();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('a failing status check keeps the code and, after a while, says why', async () => {
    await open();
    statusFails = true;
    await act(() => jest.advanceTimersByTimeAsync(3_000));
    expect(screen.getByLabelText('Kod odbioru: 0 4 8 2 1 3')).toBeOnTheScreen();
    expect(screen.queryByText(/Brak połączenia. Kod nadal działa/)).toBeNull();

    await act(() => jest.advanceTimersByTimeAsync(9_000));
    expect(screen.getByLabelText('Kod odbioru: 0 4 8 2 1 3')).toBeOnTheScreen();
    expect(screen.getByText(/Brak połączenia. Kod nadal działa/)).toBeOnTheScreen();
  });

  it.each([
    [
      { success: false, error: 'rate_limited' },
      'Za dużo prób w krótkim czasie. Odczekaj minutę i spróbuj ponownie.',
      true,
    ],
    [{ success: false, error: 'out_of_stock' }, 'Właśnie się skończyła. Zajrzyj później.', false],
    [
      { success: false, error: 'insufficient_tokens', tokens_needed: 5 },
      'Brakuje Ci 5 żetonów.',
      false,
    ],
  ])('a refused start (%j) says why', async (answer, message, retry) => {
    mockSupabase.rpc.mockResolvedValue({ data: answer, error: null });
    await open();
    expect(screen.getByText(message)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Spróbuj ponownie' }) !== null).toBe(retry);
  });

  it('offline start: says it needs the internet and offers a retry', async () => {
    mockSupabase.rpc.mockRejectedValue(new TypeError('Network request failed'));
    await open();
    expect(
      screen.getByText('Odbiór nagrody wymaga internetu. Spróbuj, gdy wróci zasięg.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });

  it('never writes the code to the console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      jest.spyOn(console, level).mockImplementation(() => undefined),
    );
    await open();
    await act(() => jest.advanceTimersByTimeAsync(10_000));
    serverStatus = 'confirmed';
    await act(() => jest.advanceTimersByTimeAsync(3_000));

    for (const spy of spies) {
      for (const args of spy.mock.calls) expect(JSON.stringify(args)).not.toContain(CODE);
      spy.mockRestore();
    }
  });
});
