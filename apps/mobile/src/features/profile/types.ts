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
  totalXp: number;
  tokens: number;
  level: number;
  /** XP at which the current level started and the next one begins. */
  levelXpStart: number;
  nextLevelXp: number | null;
}
