import { isNetworkFailure } from '@/features/rewards/redeemLogic';
import { usesMockData } from '@/lib/mockApi';
import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

/** Why the account was not deleted. Keys under `settings.delete.error`. */
export type DeleteAccountError = 'staffAccount' | 'filesRemain' | 'offline' | 'generic';

export class AccountError extends Error {
  constructor(readonly reason: DeleteAccountError) {
    super(`account action failed: ${reason}`);
    this.name = 'AccountError';
  }
}

function toAccountError(error: unknown): AccountError {
  if (error instanceof AccountError) return error;
  return new AccountError(isNetworkFailure(error) ? 'offline' : 'generic');
}

/** Everything stored about the user, as readable JSON (no reward codes, nothing about others). */
export async function exportMyData(): Promise<string> {
  if (usesMockData())
    return JSON.stringify({ format: 'culturequest-export-v1', mock: true }, null, 2);
  try {
    const { data, error } = await getSupabase().rpc('export_my_data');
    if (error) throw error;
    return JSON.stringify(data, null, 2);
  } catch (error) {
    throw toAccountError(error);
  }
}

/**
 * Removes the user's own files (avatars/{user_id}/…) through the Storage API: the database may
 * not delete Storage rows itself, and `delete_my_account` refuses while any are left.
 */
async function removeMyFiles(userId: string): Promise<void> {
  const bucket = getSupabase().storage.from('avatars');
  const { data, error } = await bucket.list(userId);
  if (error) throw error;
  const paths = (data ?? []).map((file) => `${userId}/${file.name}`);
  if (paths.length === 0) return;
  const removed = await bucket.remove(paths);
  if (removed.error) throw removed.error;
}

/** Deletes the account for good. The caller then forgets the session (forgetDeletedAccount). */
export async function deleteMyAccount(): Promise<void> {
  if (usesMockData()) return;
  let data: unknown;
  try {
    const supabase = getSupabase();
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) throw new AccountError('generic');
    await removeMyFiles(userId);
    const response = await supabase.rpc('delete_my_account');
    if (response.error) throw response.error;
    data = response.data;
  } catch (error) {
    throw toAccountError(error);
  }
  const result = toRpcResult(data as Parameters<typeof toRpcResult>[0]);
  if (result.success) return;
  if (result.error === 'staff_account') throw new AccountError('staffAccount');
  if (result.error === 'files_remain') throw new AccountError('filesRemain');
  throw new AccountError('generic');
}
