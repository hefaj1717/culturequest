import { create } from 'zustand';

import { setMockDataEnabled } from '@/lib/mockApi';
import { clearUserData } from '@/lib/queryClient';

import { fetchSessionUser, signOutOnServer, subscribeToAuthChanges } from './api';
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

/** Loads the saved session and follows later changes. Returns the unsubscribe function. */
export function startSessionSync(): () => void {
  const { setUser } = useSessionStore.getState();
  const unsubscribe = subscribeToAuthChanges((user) => useSessionStore.getState().setUser(user));
  fetchSessionUser()
    .then(setUser)
    // A session we cannot read is a signed-out phone, not a crash.
    .catch(() => setUser(null));
  return unsubscribe;
}

/** Signs out everywhere it can and wipes the user's cached data (memory and disk). */
export async function signOut(): Promise<void> {
  try {
    await signOutOnServer();
  } finally {
    await clearUserData();
    setMockDataEnabled(false);
    useSessionStore.setState({ status: 'signedOut', user: null, held: false, heldUser: undefined });
  }
}
