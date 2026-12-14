export interface University {
  id: string;
  name: string;
  shortName: string;
}

/** `pending` = picked but not proven by a student e-mail (not counted in the ranking yet). */
export type MembershipStatus = 'pending' | 'verified' | 'rejected';

/** Translation keys under `university.errors`. */
export type UniversityErrorKey =
  | 'emailDomainMismatch'
  | 'emailTaken'
  | 'alreadyVerified'
  | 'noUniversity'
  | 'rateLimited'
  | 'invalidCode'
  | 'codeExpired'
  | 'tooManyAttempts'
  | 'noPendingCode'
  | 'universityChanged'
  | 'mailFailed'
  | 'network'
  | 'generic';
