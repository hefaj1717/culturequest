import { mockResponse, usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

/** Unread notifications of the signed-in user (RLS: own rows only). */
export async function fetchUnreadCount(): Promise<number> {
  if (usesMockData()) return mockResponse(2, 0);
  const { count, error } = await getSupabase()
    .from('user_notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);
  if (error) throw error;
  return count ?? 0;
}
