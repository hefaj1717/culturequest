import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { GATE_SLOW_MS } from './gate';
import { useSessionStore } from './sessionStore';
import { useAppGate } from './useAppGate';
import { useWelcomeStore } from './welcomeStore';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

const session = {
  user: { id: '10000000-0000-4000-8000-000000000001', email: 'student@culturequest.test' },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  resetMockSupabase();
  useSessionStore.setState({ status: 'loading', user: null, held: false, heldUser: undefined });
  useWelcomeStore.persist.hasHydrated = () => true;
  mockSupabase.auth.getSession.mockResolvedValue({ data: { session }, error: null });
  // The onboarding check never answers (server unreachable, request hanging).
  mockSupabase.tables.profiles = new Promise(() => undefined);
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  onlineManager.setOnline(true);
});

describe('useAppGate after sign-in', () => {
  it('shows the waiting screen, then a way out after GATE_SLOW_MS', async () => {
    const { result } = await renderHook(() => useAppGate(), { wrapper });
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(result.current.area).toBe('loading');
    expect(result.current.view).toBe('waiting');

    await act(() => jest.advanceTimersByTimeAsync(GATE_SLOW_MS));
    expect(result.current.view).toBe('slow');
  });

  it('says "offline" at once when the check is paused for the network', async () => {
    onlineManager.setOnline(false);
    const { result } = await renderHook(() => useAppGate(), { wrapper });
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(result.current.view).toBe('offline');
  });

  it('a failed check offers retry and sign-out (error view)', async () => {
    mockSupabase.tables.profiles = { data: null, error: new Error('PGRST301') };
    const { result } = await renderHook(() => useAppGate(), { wrapper });
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(result.current.view).toBe('error');
  });
});
