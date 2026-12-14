import type { University, UniversityErrorKey } from './types';

/** Lower case without Polish diacritics, so "sklodowskiej" finds "Skłodowskiej". */
export function searchable(text: string): string {
  return text.toLocaleLowerCase('pl').replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function filterUniversities(universities: University[], query: string): University[] {
  const needle = searchable(query.trim());
  if (!needle) return universities;
  return universities.filter(
    (university) =>
      searchable(university.name).includes(needle) ||
      searchable(university.shortName).includes(needle),
  );
}

const BY_REASON: Record<string, UniversityErrorKey> = {
  email_domain_mismatch: 'emailDomainMismatch',
  email_taken: 'emailTaken',
  already_verified: 'alreadyVerified',
  no_university: 'noUniversity',
  rate_limited: 'rateLimited',
  invalid_code: 'invalidCode',
  code_expired: 'codeExpired',
  too_many_attempts: 'tooManyAttempts',
  no_pending_code: 'noPendingCode',
  university_changed: 'universityChanged',
  mail_failed: 'mailFailed',
  mail_not_configured: 'mailFailed',
};

export function universityErrorKey(reason: string | null | undefined): UniversityErrorKey {
  return (reason && BY_REASON[reason]) || 'generic';
}
