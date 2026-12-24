import { toAuthUser } from './api';
import {
  forgetDeletedAccount,
  SIGN_OUT_SERVER_WAIT_MS,
  signOut,
  useSessionStore,
  withSessionHeld,
} from './sessionStore';

const mockSignOut = jest.fn();
const mockClearUserData = jest.fn(() => Promise.resolve());

jest.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  getSupabase: () => ({ auth: { signOut: mockSignOut } }),
}));
jest.mock('@/lib/queryClient', () => ({ clearUserData: () => mockClearUserData() }));
const mockRemoveItem = jest.fn((_key: string) => Promise.resolve());
jest.mock('@/lib/secureStorage', () => ({
  largeSecureStore: { removeItem: (key: string) => mockRemoveItem(key) },
}));

describe('toAuthUser', () => {
  it('maps the Supabase user to the domain type', () => {
    expect(
      toAuthUser({ id: 'u1', email: 'ola@umcs.pl', email_confirmed_at: '2026-12-14T10:00:00Z' }),
    ).toEqual({ id: 'u1', email: 'ola@umcs.pl', emailConfirmedAt: '2026-12-14T10:00:00Z' });
  });

  it('turns missing values into null', () => {
    expect(toAuthUser({ id: 'u1' })).toEqual({ id: 'u1', email: null, emailConfirmedAt: null });
  });
});

describe('session store', () => {
  beforeEach(() => {
    useSessionStore.setState({ status: 'loading', user: null });
    mockSignOut.mockReset();
    mockClearUserData.mockClear();
  });

  it('follows the user reported by Supabase', () => {
    useSessionStore.getState().setUser({ id: 'u1', email: null, emailConfirmedAt: null });
    expect(useSessionStore.getState().status).toBe('signedIn');

    useSessionStore.getState().setUser(null);
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('keeps the dev bypass until sign-out', async () => {
    mockSignOut.mockResolvedValue({ error: null });
    useSessionStore.getState().enterDevBypass();
    useSessionStore.getState().setUser(null);
    expect(useSessionStore.getState().status).toBe('devBypass');

    await signOut();
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('signs out globally and wipes cached data', async () => {
    mockSignOut.mockResolvedValue({ error: null });
    useSessionStore.getState().setUser({ id: 'u1', email: null, emailConfirmedAt: null });

    await signOut();

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'global' });
    expect(mockClearUserData).toHaveBeenCalledTimes(1);
    expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('forgets the session on the phone when the server sign-out fails', async () => {
    mockSignOut
      .mockResolvedValueOnce({ error: new Error('offline') })
      .mockResolvedValueOnce({ error: null });

    await signOut();

    expect(mockSignOut).toHaveBeenLastCalledWith({ scope: 'local' });
    expect(mockClearUserData).toHaveBeenCalledTimes(1);
  });

  it('falls back to a local sign-out when the request throws', async () => {
    mockSignOut.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ error: null });

    await signOut();

    expect(mockSignOut).toHaveBeenLastCalledWith({ scope: 'local' });
    expect(useSessionStore.getState().status).toBe('signedOut');
  });

  it('ends signed out even when the server sign-out never answers', async () => {
    jest.useFakeTimers();
    mockSignOut.mockImplementation(() => new Promise(() => undefined));
    useSessionStore.getState().setUser({ id: 'u1', email: null, emailConfirmedAt: null });

    const done = signOut();
    await jest.advanceTimersByTimeAsync(SIGN_OUT_SERVER_WAIT_MS);
    await done;
    jest.useRealTimers();

    expect(mockRemoveItem).toHaveBeenCalledTimes(1);
    expect(mockClearUserData).toHaveBeenCalledTimes(1);
    expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('after deleting the account: signed out and wiped even when the local sign-out fails', async () => {
    mockRemoveItem.mockClear();
    mockSignOut.mockRejectedValue(new Error('refresh token not found'));
    useSessionStore.getState().setUser({ id: 'u1', email: null, emailConfirmedAt: null });

    await forgetDeletedAccount();

    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(mockRemoveItem).toHaveBeenCalledTimes(1);
    expect(mockClearUserData).toHaveBeenCalledTimes(1);
    expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', user: null });
  });

  it('parks session changes during a password reset and applies the last one after', async () => {
    useSessionStore.setState({ status: 'signedOut', user: null });
    const user = { id: 'u1', email: null, emailConfirmedAt: null };

    await withSessionHeld(async () => {
      useSessionStore.getState().setUser(user);
      expect(useSessionStore.getState().status).toBe('signedOut');
    });

    expect(useSessionStore.getState()).toMatchObject({ status: 'signedIn', user, held: false });
  });

  it('releases the hold when the reset fails', async () => {
    useSessionStore.setState({ status: 'signedOut', user: null });
    await expect(withSessionHeld(() => Promise.reject(new Error('weak')))).rejects.toThrow('weak');
    expect(useSessionStore.getState().held).toBe(false);
  });
});
