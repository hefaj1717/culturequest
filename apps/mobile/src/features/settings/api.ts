import type { Language } from '@culturequest/i18n';

import { usesMockData } from '@/lib/mockApi';
import { getSupabase } from '@/lib/supabase';

/**
 * Keeps `profiles.locale` in step with the app language, so e-mails (codes) come in the
 * language the user reads. Only the own row (RLS) and only the `locale` column (grant).
 */
export async function saveMyLocale(language: Language): Promise<void> {
  if (usesMockData()) return;
  const supabase = getSupabase();
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return;
  const { error } = await supabase.from('profiles').update({ locale: language }).eq('id', userId);
  if (error) throw error;
}
