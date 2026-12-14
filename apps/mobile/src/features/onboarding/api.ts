import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import type { OnboardingState } from './types';

export interface OnboardingRow {
  first_name: string | null;
  age_confirmed_at: string | null;
  onboarding_completed_at: string | null;
}

export function toOnboardingState(row: OnboardingRow): OnboardingState {
  return {
    firstName: row.first_name,
    ageConfirmed: row.age_confirmed_at !== null,
    completed: row.onboarding_completed_at !== null,
  };
}

export class OnboardingError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'OnboardingError';
  }
}

export async function fetchOnboardingState(userId: string): Promise<OnboardingState> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('first_name, age_confirmed_at, onboarding_completed_at')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return toOnboardingState(data);
}

async function callRpc(name: 'confirm_age' | 'complete_onboarding'): Promise<void> {
  const { data, error } = await getSupabase().rpc(name);
  if (error) throw error;
  const result = toRpcResult(data);
  if (!result.success) throw new OnboardingError(result.error ?? 'unknown');
}

export function confirmAge(): Promise<void> {
  return callRpc('confirm_age');
}

export function completeOnboarding(): Promise<void> {
  return callRpc('complete_onboarding');
}

export async function saveFirstName(userId: string, firstName: string): Promise<void> {
  const { error } = await getSupabase()
    .from('profiles')
    .update({ first_name: firstName })
    .eq('id', userId);
  if (error) throw error;
}
