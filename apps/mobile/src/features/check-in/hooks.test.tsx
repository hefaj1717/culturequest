import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { CheckInRejectedError } from './api';
import { formatCheckInLog, recordCheckInAttempt, useCheckInDevLog } from './devLog';
import { toCheckInRejection, useCheckIn } from './hooks';
import type { CheckInRequest } from './types';
import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

const EVENT_ID = '3f2b8c1e-9a4d-4e6f-8b21-5c7d9e0a1b2c';
const request: CheckInRequest = {
  code: { target: { kind: 'event', id: EVENT_ID }, payload: 'cq1.e.payload' },
  location: { latitude: 51.247, longitude: 22.5487, accuracy: 48.6 },
};

async function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = await renderHook(() => useCheckIn(), { wrapper });
  return { hook, invalidate };
}

beforeEach(() => {
  resetMockSupabase();
  useCheckInDevLog.getState().clear();
});

describe('toCheckInRejection', () => {
  it('keeps a server rejection', () => {
    const rejection = {
      code: 'qrExpired' as const,
      reason: 'qr_expired',
      distanceM: null,
      accuracyM: null,
      opensAt: null,
    };
    expect(toCheckInRejection(new CheckInRejectedError(rejection), true)).toBe(rejection);
  });

  it('says "offline" for a network failure or when the phone is offline', () => {
    expect(toCheckInRejection(new Error('Network request failed'), true).code).toBe('offline');
    expect(toCheckInRejection(new Error('boom'), false).code).toBe('offline');
  });

  it('says "generic" for anything else', () => {
    expect(toCheckInRejection(new Error('boom'), true)).toMatchObject({
      code: 'generic',
      reason: 'unexpected',
    });
  });
});

describe('useCheckIn', () => {
  it('refetches profile, passport, history, quests and event details after a check-in', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: {
        success: true,
        check_in_id: 'c1',
        xp_earned: 50,
        tokens_earned: 5,
        distance_m: 42,
        completed_quests: [],
        total_xp: 50,
        tokens: 5,
        event_title: 'Koncert',
        venue_id: 'v1',
        venue_name: 'Centrum Spotkań Kultur',
        venue_short_name: 'CSK',
        level: 1,
        previous_level: 1,
      },
      error: null,
    });
    const { hook, invalidate } = await setup();
    await act(() => hook.result.current.mutateAsync(request));

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([['profile'], ['passport'], ['visits'], ['quests'], ['eventDetails']]),
    );
    expect(useCheckInDevLog.getState().attempts[0]).toMatchObject({
      result: 'ok',
      distanceM: 42,
      accuracyM: 48.6,
    });
  });

  it('logs a refusal with its distance and changes no cached data', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'too_far', distance_m: 412 },
      error: null,
    });
    const { hook, invalidate } = await setup();
    await act(() => hook.result.current.mutate(request));
    await waitFor(() => expect(hook.result.current.isError).toBe(true));

    expect(invalidate).not.toHaveBeenCalled();
    expect(useCheckInDevLog.getState().attempts[0]).toMatchObject({
      result: 'too_far',
      distanceM: 412,
      accuracyM: 48.6,
    });
  });
});

describe('developer log', () => {
  it('records nothing outside development', () => {
    recordCheckInAttempt(
      { at: 'x', target: request.code.target, result: 'ok', distanceM: 1, accuracyM: 1 },
      false,
    );
    expect(useCheckInDevLog.getState().attempts).toEqual([]);
  });

  it('keeps the newest 30 attempts, newest first', () => {
    for (let i = 0; i < 35; i += 1) {
      recordCheckInAttempt(
        { at: String(i), target: request.code.target, result: 'ok', distanceM: i, accuracyM: 5 },
        true,
      );
    }
    const { attempts } = useCheckInDevLog.getState();
    expect(attempts).toHaveLength(30);
    expect(attempts[0]?.at).toBe('34');
  });

  it('formats one line per attempt', () => {
    expect(
      formatCheckInLog([
        {
          at: '2026-12-14T18:00:00.000Z',
          target: request.code.target,
          result: 'too_far',
          distanceM: 412,
          accuracyM: 48.6,
        },
      ]),
    ).toBe(`2026-12-14T18:00:00.000Z event:${EVENT_ID} too_far distance=412m accuracy=49m`);
  });
});
