import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { cancelRedemption, fetchRedemptionStatus, RedeemError, startRedemption } from './api';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

const started = {
  success: true,
  duplicate: false,
  redemption_id: 'h1',
  code: '048213',
  expires_at: '2026-12-24T12:05:00+00:00',
  token_cost: 20,
  reward_title: 'Kawa filtrowana',
  tokens_available: 100,
  server_now: '2026-12-24T12:00:00+00:00',
};

beforeEach(() => resetMockSupabase());

describe('startRedemption', () => {
  it('maps a new or running code', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: started, error: null });
    await expect(startRedemption('r1')).resolves.toEqual({
      redemptionId: 'h1',
      rewardId: 'r1',
      rewardTitle: 'Kawa filtrowana',
      code: '048213',
      expiresAt: '2026-12-24T12:05:00+00:00',
      serverNow: '2026-12-24T12:00:00+00:00',
      tokenCost: 20,
    });
    expect(mockSupabase.rpc).toHaveBeenCalledWith('redeem_reward_start', { p_reward_id: 'r1' });
  });

  it('passes the reason and what explains it', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'cooldown', available_at: '2026-12-31T10:00:00+00:00' },
      error: null,
    });
    const error = await startRedemption('r1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RedeemError);
    expect(error).toMatchObject({
      reason: 'cooldown',
      details: { availableAt: '2026-12-31T10:00:00+00:00' },
    });

    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'insufficient_tokens', tokens_needed: 15 },
      error: null,
    });
    await expect(startRedemption('r1')).rejects.toMatchObject({
      reason: 'insufficient_tokens',
      details: { tokensNeeded: 15 },
    });
  });

  it('a request that never reached the server is reason "network"', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: null,
      error: { message: 'TypeError: Network request failed', code: '' },
    });
    await expect(startRedemption('r1')).rejects.toMatchObject({ reason: 'network' });
    mockSupabase.rpc.mockRejectedValue(new TypeError('Network request failed'));
    await expect(startRedemption('r1')).rejects.toMatchObject({ reason: 'network' });
  });

  it('refuses an answer without a proper code', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: { ...started, code: '12' }, error: null });
    await expect(startRedemption('r1')).rejects.toMatchObject({ reason: 'unexpected' });
  });
});

describe('fetchRedemptionStatus', () => {
  it('maps my_redemption (never a code)', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [
        {
          id: 'h1',
          reward_id: 'r1',
          reward_title: 'Kawa filtrowana',
          status: 'confirmed',
          token_cost: 20,
          expires_at: '2026-12-24T12:05:00+00:00',
          confirmed_at: '2026-12-24T12:02:00+00:00',
          server_now: '2026-12-24T12:02:01+00:00',
        },
      ],
      error: null,
    });
    await expect(fetchRedemptionStatus('h1')).resolves.toEqual({
      id: 'h1',
      rewardTitle: 'Kawa filtrowana',
      status: 'confirmed',
      expiresAt: '2026-12-24T12:05:00+00:00',
      serverNow: '2026-12-24T12:02:01+00:00',
    });
  });
});

describe('cancelRedemption', () => {
  it.each([
    [{ success: true, status: 'cancelled' }, 'cancelled'],
    [{ success: true, status: 'expired' }, 'expired'],
    [{ success: false, error: 'already_confirmed' }, 'confirmed'],
    [{ success: false, error: 'not_found' }, 'cancelled'],
  ])('%j → %s', async (answer, final) => {
    mockSupabase.rpc.mockResolvedValue({ data: answer, error: null });
    await expect(cancelRedemption('h1')).resolves.toBe(final);
  });
});
