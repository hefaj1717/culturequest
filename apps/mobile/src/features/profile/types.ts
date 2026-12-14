import type { Enums } from '@culturequest/db-types';

export type MembershipStatus = Enums<'membership_status'>;

/** The signed-in user's profile. Levels are computed in Postgres. */
export interface University {
  id: string;
  name: string;
}

export interface MyProfile {
  id: string;
  firstName: string;
  lastName: string | null;
  avatarUrl: string | null;
  university: University | null;
  /** Null without a university; `pending` until the student e-mail is confirmed. */
  membershipStatus: MembershipStatus | null;
  totalXp: number;
  tokens: number;
  /** Tokens minus those held by a reward code that is waiting for the partner. */
  tokensAvailable: number;
  level: number;
  /** XP at which the current level started and the next one begins. */
  levelXpStart: number;
  nextLevelXp: number | null;
}
