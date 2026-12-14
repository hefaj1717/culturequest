import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { SignInScreen } from './SignInScreen';
import { SignUpScreen } from './SignUpScreen';
import { VerifyEmailScreen } from './VerifyEmailScreen';
import { useSessionStore } from './sessionStore';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

const ok = { data: { user: null, session: null }, error: null };

beforeEach(() => {
  resetMockSupabase();
  jest.mocked(router.push).mockClear();
  useSessionStore.setState({ status: 'signedOut', user: null, held: false, heldUser: undefined });
});

async function fill(label: string, value: string) {
  await fireEvent.changeText(screen.getByLabelText(label), value);
}

describe('SignInScreen', () => {
  it('explains empty fields without calling the server', async () => {
    await renderWithProviders(<SignInScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Zaloguj się' }));
    expect(await screen.findByText('Wpisz adres e-mail.')).toBeOnTheScreen();
    expect(screen.getByText('Wpisz hasło.')).toBeOnTheScreen();
    expect(mockSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('signs in with the captcha token', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValue(ok);
    await renderWithProviders(<SignInScreen />);
    await fill('E-mail', ' Ola@UMCS.pl ');
    await fill('Hasło', 'dlugiehaslo1');
    await fireEvent.press(screen.getByRole('button', { name: 'Zaloguj się' }));
    await waitFor(() =>
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'ola@umcs.pl',
        password: 'dlugiehaslo1',
        options: { captchaToken: 'captcha-token' },
      }),
    );
  });

  it('shows a wrong password in words', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      ...ok,
      error: { code: 'invalid_credentials', status: 400 },
    });
    await renderWithProviders(<SignInScreen />);
    await fill('E-mail', 'ola@umcs.pl');
    await fill('Hasło', 'zlehaslo');
    await fireEvent.press(screen.getByRole('button', { name: 'Zaloguj się' }));
    expect(await screen.findByText('Nieprawidłowy e-mail lub hasło.')).toBeOnTheScreen();
  });

  it('sends an unconfirmed account back to the code screen', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      ...ok,
      error: { code: 'email_not_confirmed', status: 400 },
    });
    await renderWithProviders(<SignInScreen />);
    await fill('E-mail', 'ola@umcs.pl');
    await fill('Hasło', 'dlugiehaslo1');
    await fireEvent.press(screen.getByRole('button', { name: 'Zaloguj się' }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/verify-email',
        params: { email: 'ola@umcs.pl' },
      }),
    );
  });

  it('offers the dev bypass in development', async () => {
    await renderWithProviders(<SignInScreen />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Pomiń logowanie (tryb deweloperski)' }),
    );
    expect(useSessionStore.getState().status).toBe('devBypass');
  });

  it('hides Apple and Google while their flags are off', async () => {
    await renderWithProviders(<SignInScreen />);
    expect(screen.queryByRole('button', { name: 'Kontynuuj z Google' })).toBeNull();
  });
});

describe('SignUpScreen', () => {
  it('needs the 16+ declaration and a 10-character password', async () => {
    await renderWithProviders(<SignUpScreen />);
    await fill('E-mail', 'ola@umcs.pl');
    await fill('Hasło', 'krotkie');
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    expect(await screen.findByText('Hasło musi mieć co najmniej 10 znaków.')).toBeOnTheScreen();
    expect(screen.getByText('Bez tego nie możemy założyć konta.')).toBeOnTheScreen();
    expect(mockSupabase.auth.signUp).not.toHaveBeenCalled();
  });

  it('creates the account with the age declaration and opens the code screen', async () => {
    mockSupabase.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [{}] }, session: null },
      error: null,
    });
    await renderWithProviders(<SignUpScreen />);
    await fill('E-mail', 'ola@umcs.pl');
    await fill('Hasło', 'dlugiehaslo1');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Mam ukończone 16 lat' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/verify-email',
        params: { email: 'ola@umcs.pl' },
      }),
    );
    expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
      email: 'ola@umcs.pl',
      password: 'dlugiehaslo1',
      options: { captchaToken: 'captcha-token', data: { locale: 'pl', age_confirmed: true } },
    });
  });

  it('says when the address already has an account', async () => {
    mockSupabase.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [] }, session: null },
      error: null,
    });
    await renderWithProviders(<SignUpScreen />);
    await fill('E-mail', 'ola@umcs.pl');
    await fill('Hasło', 'dlugiehaslo1');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Mam ukończone 16 lat' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    expect(
      await screen.findByText('Konto z tym adresem już istnieje. Zaloguj się.'),
    ).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('VerifyEmailScreen', () => {
  it('checks the code format, then verifies it', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValue(ok);
    await renderWithProviders(<VerifyEmailScreen email="ola@umcs.pl" />);
    expect(
      screen.getByText('Wysłaliśmy 6-cyfrowy kod na ola@umcs.pl. Wpisz go tutaj.'),
    ).toBeOnTheScreen();
    await fill('Kod z e-maila', '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(await screen.findByText('Kod ma 6 cyfr.')).toBeOnTheScreen();

    await fill('Kod z e-maila', '042137');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    await waitFor(() =>
      expect(mockSupabase.auth.verifyOtp).toHaveBeenCalledWith({
        email: 'ola@umcs.pl',
        token: '042137',
        type: 'signup',
      }),
    );
  });

  it('shows an expired code in words', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValue({ ...ok, error: { code: 'otp_expired' } });
    await renderWithProviders(<VerifyEmailScreen email="ola@umcs.pl" />);
    await fill('Kod z e-maila', '042137');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź' }));
    expect(await screen.findByText('Kod jest nieprawidłowy albo wygasł.')).toBeOnTheScreen();
  });
});
