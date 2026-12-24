import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { confirmCode, fetchIsPartner } from './api';
import { confirmErrorKey, isCompleteCode, normalizeCode } from './logic';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);

beforeEach(() => resetMockSupabase());

describe('normalizeCode', () => {
  it.each([
    ['482913', '482913'],
    ['482 913', '482913'],
    [' 48-29-13 ', '482913'],
    ['cqr1.482913', '482913'],
    ['48291399', '482913'],
    ['abc', ''],
  ])('%s → %s', (input, digits) => {
    expect(normalizeCode(input)).toBe(digits);
  });

  it('needs all six digits', () => {
    expect(isCompleteCode('48291')).toBe(false);
    expect(isCompleteCode('482913')).toBe(true);
  });
});

describe('confirmErrorKey', () => {
  it.each([
    ['invalid_code', 'invalid'],
    ['code_expired', 'expired'],
    ['own_code', 'ownCode'],
    ['reward_unavailable', 'withdrawn'],
    ['out_of_stock', 'outOfStock'],
    ['insufficient_tokens', 'notEnoughTokens'],
    ['rate_limited', 'rateLimited'],
    ['not_allowed', 'notAllowed'],
    ['network', 'offline'],
    ['new_thing', 'generic'],
  ])('%s → %s', (reason, key) => {
    expect(confirmErrorKey(reason)).toBe(key);
  });
});

describe('fetchIsPartner', () => {
  it('reads the role from user_roles', async () => {
    mockSupabase.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'u1' } } },
    });
    mockSupabase.tables.user_roles = { data: [{ role: 'partner' }], error: null };
    await expect(fetchIsPartner()).resolves.toBe(true);
    expect(mockSupabase.from).toHaveBeenCalledWith('user_roles');

    mockSupabase.tables.user_roles = { data: [], error: null };
    await expect(fetchIsPartner()).resolves.toBe(false);
  });

  it('no session: not a partner', async () => {
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    await expect(fetchIsPartner()).resolves.toBe(false);
  });
});

describe('confirmCode', () => {
  it('success returns the reward name', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: true, reward_title: 'Kawa filtrowana', token_cost: 20 },
      error: null,
    });
    await expect(confirmCode('482913')).resolves.toEqual({
      ok: true,
      rewardTitle: 'Kawa filtrowana',
      tokenCost: 20,
    });
    expect(mockSupabase.rpc).toHaveBeenCalledWith('redeem_reward_confirm', { p_code: '482913' });
  });

  it('a withdrawn reward keeps its name for the message', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'reward_unavailable', reward_title: 'Ciasto dnia' },
      error: null,
    });
    await expect(confirmCode('482913')).resolves.toEqual({
      ok: false,
      reason: 'withdrawn',
      rewardTitle: 'Ciasto dnia',
    });
  });

  it('no connection is "offline"', async () => {
    mockSupabase.rpc.mockRejectedValue(new TypeError('Network request failed'));
    await expect(confirmCode('482913')).resolves.toMatchObject({ ok: false, reason: 'offline' });
  });
});
