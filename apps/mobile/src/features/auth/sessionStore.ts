import { create } from 'zustand';

import { trace } from '@/lib/debugTrace';
import { setMockDataEnabled } from '@/lib/mockApi';
import { clearUserData } from '@/lib/queryClient';

import {
  fetchSessionUser,
  forgetSessionOnPhone,
  signOutOnPhone,
  signOutOnServer,
  subscribeToAuthChanges,
} from './api';
import type { AuthStatus, AuthUser } from './types';

interface SessionState {
  status: AuthStatus;
  user: AuthUser | null;
  /**
   * While true, Supabase updates are parked in `heldUser` instead of switching screens.
   * Password reset needs it: the recovery code signs the user in before the new password is set.
   */
  held: boolean;
  heldUser: AuthUser | null | undefined;
  /** Sets status and user from what Supabase reports. Ignored while the dev bypass is on. */
  setUser: (user: AuthUser | null) => void;
  enterDevBypass: () => void;
}

/**
 * Who is signed in. Supabase owns the session; this store only mirrors it for rendering and
 * routing, so it is client state (Zustand), not a server query.
 */
export const useSessionStore = create<SessionState>((set, get) => ({
  status: 'loading',
  user: null,
  held: false,
  heldUser: undefined,
  setUser: (user) => {
    const state = get();
    if (state.status === 'devBypass') return;
    if (state.held) {
      set({ heldUser: user });
      return;
    }
    set({ user, status: user ? 'signedIn' : 'signedOut' });
  },
  enterDevBypass: () => {
    if (!__DEV__) return;
    setMockDataEnabled(true);
    set({ status: 'devBypass', user: null });
  },
}));

/** Runs `task` with session changes parked, then applies the last one. */
export async function withSessionHeld<T>(task: () => Promise<T>): Promise<T> {
  useSessionStore.setState({ held: true, heldUser: undefined });
  try {
    return await task();
  } finally {
    const { heldUser } = useSessionStore.getState();
    useSessionStore.setState({ held: false, heldUser: undefined });
    if (heldUser !== undefined) useSessionStore.getState().setUser(heldUser);
  }
}

/** Reads the saved session again (the gate's "Spróbuj ponownie" while it is still unknown). */
export function reloadSession(): void {
  const { setUser } = useSessionStore.getState();
  fetchSessionUser()
    .then(setUser)
    // A session we cannot read is a signed-out phone, not a crash.
    .catch(() => setUser(null));
}

/** Loads the saved session and follows later changes. Returns the unsubscribe function. */
export function startSessionSync(): () => void {
  const unsubscribe = subscribeToAuthChanges((user, event) => {
    // TEMPORARY trace: Supabase events can arrive during sign-out and set the status again.
    trace('auth:event', {
      event,
      hasUser: user !== null,
      status: useSessionStore.getState().status,
    });
    useSessionStore.getState().setUser(user);
  });
  reloadSession();
  return unsubscribe;
}

/** Server sign-out may wait on the network or on Supabase's session lock; we do not. */
export const SIGN_OUT_SERVER_WAIT_MS = 8_000;

function waitAtMost(task: Promise<void>, ms: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('sign-out timed out')), ms);
    task.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/**
 * Signs out everywhere it can and always ends signed out on this phone: if the server does not
 * answer (offline, hanging request), the saved session is deleted locally, then the user's
 * cached data is wiped (memory and disk).
 */
export async function signOut(): Promise<void> {
  trace('signOut:start', { status: useSessionStore.getState().status });
  try {
    await waitAtMost(signOutOnServer(), SIGN_OUT_SERVER_WAIT_MS).catch((error: unknown) => {
      trace('signOut:serverFailed', { error: String(error) });
      return forgetSessionOnPhone();
    });
    trace('signOut:serverDone');
  } finally {
    await clearUserData();
    trace('signOut:cacheCleared');
    setMockDataEnabled(false);
    useSessionStore.setState({ status: 'signedOut', user: null, held: false, heldUser: undefined });
    trace('signOut:stateSet', { status: useSessionStore.getState().status });
  }
}

/**
 * After `delete_my_account`: the user no longer exists, so nothing is asked of the server
 * beyond a local sign-out. The saved session and every cached byte are removed whatever that
 * call does (it may fail: the refresh token died with the account).
 */
export async function forgetDeletedAccount(): Promise<void> {
  try {
    await waitAtMost(signOutOnPhone(), SIGN_OUT_SERVER_WAIT_MS).catch(() => undefined);
  } finally {
    await forgetSessionOnPhone();
    await clearUserData();
    setMockDataEnabled(false);
    useSessionStore.setState({ status: 'signedOut', user: null, held: false, heldUser: undefined });
  }
}
