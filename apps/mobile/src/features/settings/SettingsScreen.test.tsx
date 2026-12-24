import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import i18n from '@/lib/i18n';
import { hydratePreferences, PREFERENCES_KEY, resetPreferencesForTests } from '@/lib/preferences';
import { useThemePreference } from '@/theme';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { SettingsScreen } from './SettingsScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const profileRow = (membership: string | null) => ({
  id: 'u1',
  first_name: 'Ola',
  last_name: 'Nowak',
  avatar_url: null,
  locale: 'pl',
  university_id: membership ? 'umcs' : null,
  university_name: membership ? 'Uniwersytet Marii Curie-Skłodowskiej' : null,
  membership_status: membership,
  total_xp: 0,
  tokens: 0,
  tokens_available: 0,
  level: 1,
  level_xp_start: 0,
  next_level_xp: 100,
});

let membership: string | null = 'verified';

beforeEach(async () => {
  resetMockSupabase();
  await AsyncStorage.clear();
  resetPreferencesForTests();
  await hydratePreferences();
  await i18n.changeLanguage('pl');
  membership = 'verified';
  mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
  mockSupabase.auth.signOut.mockResolvedValue({ error: null });
  mockSupabase.rpc.mockImplementation((name: string) =>
    name === 'get_my_profile'
      ? Promise.resolve({ data: [profileRow(membership)], error: null })
      : Promise.resolve({ data: null, error: new Error(`unexpected ${name}`) }),
  );
  mockSupabase.tables.profiles = { data: null, error: null };
  (router.push as jest.Mock).mockClear();
});

afterAll(async () => {
  await i18n.changeLanguage('pl');
});

describe('SettingsScreen', () => {
  it('theme: applied at once and saved on the phone', async () => {
    await renderWithProviders(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ciemny' }));
    expect(useThemePreference.getState().preference).toBe('dark');
    expect(JSON.parse((await AsyncStorage.getItem(PREFERENCES_KEY)) ?? '{}')).toMatchObject({
      theme: 'dark',
    });
  });

  it('language: the screen switches, the account locale follows', async () => {
    await renderWithProviders(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'English' }));
    expect(await screen.findByText('Settings')).toBeOnTheScreen();
    await act(async () => undefined);
    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
  });

  it('university: verified, opens the picker', async () => {
    await renderWithProviders(<SettingsScreen />);
    expect(await screen.findByText('Uniwersytet Marii Curie-Skłodowskiej')).toBeOnTheScreen();
    expect(screen.getByText('Potwierdzona e-mailem studenckim')).toBeOnTheScreen();
    expect(screen.queryByText('E-mail studencki')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Zmień uczelnię/ }));
    expect(router.push).toHaveBeenCalledWith('/settings/university');
  });

  it('university pending: offers the student e-mail', async () => {
    membership = 'pending';
    await renderWithProviders(<SettingsScreen />);
    await fireEvent.press(await screen.findByText('E-mail studencki'));
    expect(router.push).toHaveBeenCalledWith('/settings/student-email');
  });

  it('sign-out lives here, dev tools only in development', async () => {
    await renderWithProviders(<SettingsScreen />);
    expect(screen.getByRole('button', { name: 'Wyloguj się' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kod QR do testów' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Wyloguj się' }));
    await act(async () => undefined);
    expect(mockSupabase.auth.signOut).toHaveBeenCalled();
  });

  it('profile error: the university section offers a retry, the rest still works', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: new Error('boom') });
    await renderWithProviders(<SettingsScreen />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ciemny' })).toBeOnTheScreen();
  });
});
