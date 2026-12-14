import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import { universityErrorKey } from './logic';
import type { MembershipStatus, University, UniversityErrorKey } from './types';

export interface UniversityRow {
  id: string;
  name: string;
  short_name: string;
}

export function toUniversity(row: UniversityRow): University {
  return { id: row.id, name: row.name, shortName: row.short_name };
}

export class UniversityError extends Error {
  constructor(
    readonly key: UniversityErrorKey,
    /** Only for `invalidCode`. */
    readonly attemptsLeft: number | null = null,
  ) {
    super(key);
    this.name = 'UniversityError';
  }
}

function toStatus(value: unknown): MembershipStatus | null {
  return value === 'pending' || value === 'verified' || value === 'rejected' ? value : null;
}

export async function fetchUniversities(): Promise<University[]> {
  const { data, error } = await getSupabase()
    .from('universities')
    .select('id, name, short_name')
    .order('name');
  if (error) throw error;
  return data.map(toUniversity);
}

/** The confirmed login e-mail is a student e-mail: returns the (now verified) university id. */
export async function claimUniversityFromLoginEmail(): Promise<string | null> {
  const { data, error } = await getSupabase().rpc('claim_university_from_login_email');
  if (error) throw error;
  const result = toRpcResult(data);
  const id = result.fields.university_id;
  return result.success && typeof id === 'string' ? id : null;
}

/** `null` = "Nie studiuję". Returns the membership status (null without a university). */
export async function setMyUniversity(
  universityId: string | null,
): Promise<MembershipStatus | null> {
  // The RPC accepts null; the generated type says string because of the SQL signature.
  const { data, error } = await getSupabase().rpc('set_my_university', {
    p_university_id: universityId as string,
  });
  if (error) throw error;
  const result = toRpcResult(data);
  if (!result.success) throw new UniversityError(universityErrorKey(result.error));
  return toStatus(result.fields.status);
}

/** Asks the student-email-code Edge Function to e-mail a code. Returns the normalised e-mail. */
export async function requestStudentEmailCode(
  studentEmail: string,
  language: string,
): Promise<string> {
  const { data, error } = await getSupabase().functions.invoke<{ studentEmail: string }>(
    'student-email-code',
    { body: { studentEmail, language: language === 'en' ? 'en' : 'pl' } },
  );
  if (error instanceof FunctionsHttpError) {
    const body: unknown = await (error.context as Response).json().catch(() => null);
    const reason =
      typeof body === 'object' && body !== null && 'error' in body ? String(body.error) : null;
    throw new UniversityError(universityErrorKey(reason));
  }
  if (error instanceof FunctionsFetchError) throw new UniversityError('network');
  if (error || !data) throw new UniversityError('generic');
  return data.studentEmail;
}

export async function verifyStudentEmailCode(code: string): Promise<void> {
  const { data, error } = await getSupabase().rpc('verify_student_email_code', { p_code: code });
  if (error) throw error;
  const result = toRpcResult(data);
  if (result.success) return;
  const left = result.fields.attempts_left;
  throw new UniversityError(
    universityErrorKey(result.error),
    typeof left === 'number' ? left : null,
  );
}
