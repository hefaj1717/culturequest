import { CheckInRejectedError, readSuccessRow, submitCheckIn, toCheckInSuccess } from './api';
import type { CheckInSuccessRow } from './api';
import type { CheckInRequest } from './types';
import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

const EVENT_ID = '3f2b8c1e-9a4d-4e6f-8b21-5c7d9e0a1b2c';
const VENUE_ID = '7a1c2d3e-4f50-4612-8a9b-0c1d2e3f4a5b';

const request: CheckInRequest = {
  code: { target: { kind: 'event', id: EVENT_ID }, payload: 'cq1.e.payload' },
  location: { latitude: 51.247, longitude: 22.5487, accuracy: 12 },
};

const successRow: CheckInSuccessRow = {
  check_in_id: 'c1',
  xp_earned: 50,
  tokens_earned: 5,
  distance_m: 42,
  completed_quests: [{ quest_id: 'q1', title: 'Szlak bram', xp_earned: 150, tokens_earned: 15 }],
  total_xp: 210,
  tokens: 20,
  event_title: 'Koncert w CSK',
  venue_id: VENUE_ID,
  venue_name: 'Centrum Spotkań Kultur',
  venue_short_name: 'CSK',
  level: 2,
  previous_level: 1,
};

beforeEach(() => resetMockSupabase());

describe('toCheckInSuccess', () => {
  it('maps the answer to the camelCase domain type', () => {
    expect(toCheckInSuccess(successRow, request.code.target)).toEqual({
      checkInId: 'c1',
      target: { kind: 'event', id: EVENT_ID },
      eventTitle: 'Koncert w CSK',
      venue: { id: VENUE_ID, name: 'Centrum Spotkań Kultur', shortName: 'CSK' },
      xpEarned: 50,
      tokensEarned: 5,
      distanceM: 42,
      completedQuests: [{ id: 'q1', title: 'Szlak bram', xpEarned: 150, tokensEarned: 15 }],
      totalXp: 210,
      tokens: 20,
      level: 2,
      previousLevel: 1,
    });
  });
});

describe('readSuccessRow', () => {
  it('accepts a full answer and a venue answer without an event title', () => {
    expect(readSuccessRow({ success: true, ...successRow })).toEqual(successRow);
    expect(readSuccessRow({ ...successRow, event_title: null })?.event_title).toBeNull();
  });

  it('rejects an answer without the 0004 fields', () => {
    const { level: _level, ...old } = successRow;
    expect(readSuccessRow(old)).toBeNull();
  });

  it('rejects a malformed quest', () => {
    expect(readSuccessRow({ ...successRow, completed_quests: [{ title: 'x' }] })).toBeNull();
  });
});

describe('submitCheckIn', () => {
  it('calls check_in for an event code with the location', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: { success: true, ...successRow }, error: null });
    const result = await submitCheckIn(request);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('check_in', {
      p_event_id: EVENT_ID,
      p_qr_payload: 'cq1.e.payload',
      p_lat: 51.247,
      p_lng: 22.5487,
      p_accuracy: 12,
    });
    expect(result.xpEarned).toBe(50);
  });

  it('calls check_in_venue for a venue code', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: true, ...successRow, event_title: null },
      error: null,
    });
    await submitCheckIn({
      ...request,
      code: { ...request.code, target: { kind: 'venue', id: VENUE_ID } },
    });
    expect(mockSupabase.rpc).toHaveBeenCalledWith(
      'check_in_venue',
      expect.objectContaining({ p_venue_id: VENUE_ID }),
    );
  });

  it('turns a refusal into a rejection with the numbers the screen needs', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'too_far', distance_m: 412 },
      error: null,
    });
    await expect(submitCheckIn(request)).rejects.toMatchObject({
      rejection: {
        code: 'tooFar',
        reason: 'too_far',
        distanceM: 412,
        accuracyM: null,
        opensAt: null,
      },
    });
  });

  it('passes opens_at for an event that has not started', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'event_not_started', opens_at: '2026-12-14T18:30:00+00:00' },
      error: null,
    });
    await expect(submitCheckIn(request)).rejects.toMatchObject({
      rejection: { code: 'notStarted', opensAt: '2026-12-14T18:30:00+00:00' },
    });
  });

  it('rejects an answer it cannot read instead of guessing', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: { success: true }, error: null });
    const error: unknown = await submitCheckIn(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CheckInRejectedError);
    expect((error as CheckInRejectedError).rejection.code).toBe('generic');
  });

  it('throws transport errors as they are', async () => {
    const transport = new Error('TypeError: Network request failed');
    mockSupabase.rpc.mockResolvedValue({ data: null, error: transport });
    await expect(submitCheckIn(request)).rejects.toBe(transport);
  });
});
