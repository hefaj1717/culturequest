/** Shape returned by the planned `get_my_profile()` RPC. Levels are computed in Postgres. */
export interface University {
  id: string;
  name: string;
}

export interface MyProfile {
  id: string;
  first_name: string;
  last_name: string | null;
  avatar_url: string | null;
  university: University | null;
  total_xp: number;
  tokens: number;
  level: number;
  /** XP at which the current level started and the next one begins. */
  level_xp_start: number;
  next_level_xp: number | null;
}
