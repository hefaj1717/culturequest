import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { deleteMyAccount, exportMyData } from './accountApi';
import { DeleteAccountScreen } from './DeleteAccountScreen';
import { SettingsScreen } from './SettingsScreen';

const mockForget = jest.fn(() => Promise.resolve());
jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('@/features/auth/sessionStore', () => ({ forgetDeletedAccount: () => mockForget() }));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

beforeEach(() => {
  resetMockSupabase();
  mockForget.mockClear();
  mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
});
afterEach(() => onlineManager.setOnline(true));

describe('exportMyData', () => {
  it('returns the export as readable JSON', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: { format: 'culturequest-export-v1' }, error: null });
    await expect(exportMyData()).resolves.toContain('"format": "culturequest-export-v1"');
    expect(mockSupabase.rpc).toHaveBeenCalledWith('export_my_data');
  });

  it('offline: reason "offline"', async () => {
    mockSupabase.rpc.mockRejectedValue(new TypeError('Network request failed'));
    await expect(exportMyData()).rejects.toMatchObject({ reason: 'offline' });
  });
});

describe('deleteMyAccount', () => {
  it('removes the own files first, then deletes the account', async () => {
    mockSupabase.bucket.list.mockResolvedValue({ data: [{ name: 'me.jpg' }], error: null });
    mockSupabase.rpc.mockResolvedValue({ data: { success: true }, error: null });
    await deleteMyAccount();
    expect(mockSupabase.storage.from).toHaveBeenCalledWith('avatars');
    expect(mockSupabase.bucket.list).toHaveBeenCalledWith('u1');
    expect(mockSupabase.bucket.remove).toHaveBeenCalledWith(['u1/me.jpg']);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('delete_my_account');
    expect(mockSupabase.bucket.remove.mock.invocationCallOrder[0]).toBeLessThan(
      mockSupabase.rpc.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('files that cannot be removed stop the deletion', async () => {
    mockSupabase.bucket.list.mockResolvedValue({ data: [{ name: 'me.jpg' }], error: null });
    mockSupabase.bucket.remove.mockResolvedValue({ data: null, error: new Error('denied') });
    await expect(deleteMyAccount()).rejects.toMatchObject({ reason: 'generic' });
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ['staff_account', 'staffAccount'],
    ['files_remain', 'filesRemain'],
    ['not_authenticated', 'generic'],
  ])('%s → %s', async (error, reason) => {
    mockSupabase.rpc.mockResolvedValue({ data: { success: false, error }, error: null });
    await expect(deleteMyAccount()).rejects.toMatchObject({ reason });
  });
});

describe('DeleteAccountScreen', () => {
  it('says what disappears and that it cannot be undone; confirming deletes and signs out', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: { success: true }, error: null });
    await renderWithProviders(<DeleteAccountScreen />);
    expect(screen.getByText('Usunąć konto?')).toBeOnTheScreen();
    expect(
      screen.getByText('Tego nie da się cofnąć. Konto i dane znikną od razu.'),
    ).toBeOnTheScreen();
    expect(screen.getByText(/XP, poziom i wszystkie żetony/)).toBeOnTheScreen();
    // No password field (agreed).
    expect(screen.queryByLabelText(/Hasło/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Usuń konto na zawsze' }));
    await act(async () => undefined);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('delete_my_account');
    expect(mockForget).toHaveBeenCalledTimes(1);
  });

  it('a staff account: deleted by hand, "Skontaktuj się z nami"', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'staff_account' },
      error: null,
    });
    await renderWithProviders(<DeleteAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Usuń konto na zawsze' }));
    expect(await screen.findByText(/Skontaktuj się z nami\.$/)).toBeOnTheScreen();
    expect(mockForget).not.toHaveBeenCalled();
  });

  it('offline: the button is off and says why', async () => {
    await renderWithProviders(<DeleteAccountScreen />);
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByText('Usunięcie konta wymaga internetu.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Usuń konto na zawsze' })).toBeDisabled();
  });
});

describe('export from settings', () => {
  it('opens the share sheet with the JSON', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    mockSupabase.rpc.mockImplementation((name: string) =>
      Promise.resolve(
        name === 'export_my_data'
          ? { data: { format: 'culturequest-export-v1' }, error: null }
          : { data: null, error: new Error(name) },
      ),
    );
    await renderWithProviders(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pobierz moje dane' }));
    await act(async () => undefined);
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'CultureQuest – moje dane',
        message: expect.stringContaining('culturequest-export-v1'),
      }),
    );
  });
});
