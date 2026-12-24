import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { PartnerConfirmScreen } from './PartnerConfirmScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

function asPartner(isPartner = true) {
  mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'p1' } } } });
  mockSupabase.tables.user_roles = {
    data: isPartner ? [{ role: 'partner' }] : [{ role: 'student' }],
    error: null,
  };
}

beforeEach(() => resetMockSupabase());
afterEach(() => onlineManager.setOnline(true));

async function typeCode(value: string) {
  await fireEvent.changeText(await screen.findByLabelText('Kod odbioru'), value);
}

describe('PartnerConfirmScreen', () => {
  it('is only for partners', async () => {
    asPartner(false);
    await renderWithProviders(<PartnerConfirmScreen />);
    expect(await screen.findByText('Ten ekran jest dla kont partnerów.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Kod odbioru')).toBeNull();
  });

  it('confirms once on a double tap, shows the reward big and "Następny kod"', async () => {
    asPartner();
    let answer: (value: unknown) => void = () => undefined;
    mockSupabase.rpc.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    await renderWithProviders(<PartnerConfirmScreen />);
    await typeCode('cqr1.482913');
    const button = screen.getByRole('button', { name: 'Potwierdź' });
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(mockSupabase.rpc).toHaveBeenCalledTimes(1);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('redeem_reward_confirm', { p_code: '482913' });

    await act(async () =>
      answer({
        data: { success: true, reward_title: 'Kawa filtrowana', token_cost: 20 },
        error: null,
      }),
    );
    expect(await screen.findByText('Odbiór potwierdzony')).toBeOnTheScreen();
    expect(screen.getByText('Kawa filtrowana')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Następny kod' }));
    expect(screen.getByLabelText('Kod odbioru').props.value).toBe('');
  });

  it('needs all six digits', async () => {
    asPartner();
    await renderWithProviders(<PartnerConfirmScreen />);
    await typeCode('4829');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid_code', 'Nie ma takiego kodu w Twoim lokalu. Sprawdź cyfry.'],
    ['code_expired', 'Ten kod wygasł. Poproś o wygenerowanie nowego.'],
    ['own_code', 'To Twój własny kod. Nie możesz go potwierdzić.'],
    ['rate_limited', 'Za dużo prób w krótkim czasie. Odczekaj minutę.'],
  ])('%s has its own message', async (reason, message) => {
    asPartner();
    mockSupabase.rpc.mockResolvedValue({ data: { success: false, error: reason }, error: null });
    await renderWithProviders(<PartnerConfirmScreen />);
    await typeCode('482913');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  it('a withdrawn reward names it', async () => {
    asPartner();
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'reward_unavailable', reward_title: 'Ciasto dnia' },
      error: null,
    });
    await renderWithProviders(<PartnerConfirmScreen />);
    await typeCode('482913');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(await screen.findByText(/Nagroda „Ciasto dnia” została wycofana/)).toBeOnTheScreen();
  });

  it('offline: says so and does not send', async () => {
    asPartner();
    await renderWithProviders(<PartnerConfirmScreen />);
    await typeCode('482913');
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByText('Brak internetu. Potwierdzenie wymaga połączenia.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });
});
