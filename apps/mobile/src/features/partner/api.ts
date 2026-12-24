import { isNetworkFailure } from '@/features/rewards/redeemLogic';
import { usesMockData } from '@/lib/mockApi';
import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import { confirmErrorKey } from './logic';
import type { ConfirmResult } from './types';

/**
 * Whether the signed-in user is a partner (role from `user_roles`, never user_metadata). This
 * only decides whether to show the entry; `redeem_reward_confirm` checks role and membership.
 */
export async function fetchIsPartner(): Promise<boolean> {
  if (usesMockData()) return false;
  const supabase = getSupabase();
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return false;
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'partner');
  if (error) throw error;
  return (data ?? []).some((row) => row.role === 'partner');
}

/** Confirms a student's 6-digit code. Refusals come back as a result, not as a throw. */
export async function confirmCode(code: string): Promise<ConfirmResult> {
  let data: unknown;
  try {
    const response = await getSupabase().rpc('redeem_reward_confirm', { p_code: code });
    if (response.error) throw response.error;
    data = response.data;
  } catch (error) {
    return {
      ok: false,
      reason: confirmErrorKey(isNetworkFailure(error) ? 'network' : null),
      rewardTitle: null,
    };
  }
  const result = toRpcResult(data as Parameters<typeof toRpcResult>[0]);
  const title = typeof result.fields.reward_title === 'string' ? result.fields.reward_title : null;
  if (result.success) {
    const cost = result.fields.token_cost;
    return { ok: true, rewardTitle: title ?? '', tokenCost: typeof cost === 'number' ? cost : 0 };
  }
  return { ok: false, reason: confirmErrorKey(result.error), rewardTitle: title };
}
