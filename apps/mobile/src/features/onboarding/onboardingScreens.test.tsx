import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '@/features/auth/sessionStore';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { AgeScreen } from './AgeScreen';
import { NotificationsScreen } from './NotificationsScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
const mockRequestPermission = jest.fn();
jest.mock('./permissions', () => ({
  requestNotificationPermission: () => mockRequestPermission(),
}));

beforeEach(() => {
  resetMockSupabase();
  mockRequestPermission.mockReset();
  mockSupabase.rpc.mockResolvedValue({ data: { success: true }, error: null });
  useSessionStore.setState({
    status: 'signedIn',
    user: { id: 'u1', email: 'ola@umcs.pl', emailConfirmedAt: '2026-12-14T10:00:00Z' },
  });
});

describe('AgeScreen', () => {
  it('needs the box ticked before confirming', async () => {
    const onDone = jest.fn();
    await renderWithProviders(<AgeScreen onDone={onDone} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    expect(screen.getByText('Bez tego nie możemy założyć konta.')).toBeOnTheScreen();
    expect(mockSupabase.rpc).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Mam ukończone 16 lat' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(mockSupabase.rpc).toHaveBeenCalledWith('confirm_age');
  });
});

describe('NotificationsScreen', () => {
  it('finishes onboarding after the system prompt', async () => {
    mockRequestPermission.mockResolvedValue(true);
    await renderWithProviders(<NotificationsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Włącz powiadomienia' }));
    await waitFor(() => expect(mockSupabase.rpc).toHaveBeenCalledWith('complete_onboarding'));
    expect(mockRequestPermission).toHaveBeenCalled();
  });

  it('finishes onboarding even when the prompt fails', async () => {
    mockRequestPermission.mockRejectedValue(new Error('Expo Go'));
    await renderWithProviders(<NotificationsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Włącz powiadomienia' }));
    await waitFor(() => expect(mockSupabase.rpc).toHaveBeenCalledWith('complete_onboarding'));
  });

  it('can be declined without the system prompt', async () => {
    await renderWithProviders(<NotificationsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Nie teraz' }));
    await waitFor(() => expect(mockSupabase.rpc).toHaveBeenCalledWith('complete_onboarding'));
    expect(mockRequestPermission).not.toHaveBeenCalled();
  });
});
