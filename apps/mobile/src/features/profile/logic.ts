import type { MyProfile } from './types';

export const MAX_LEVEL = 5;

export interface LevelProgress {
  /** 0–1 within the current level; 1 at the top level. */
  fraction: number;
  /** XP still missing to the next level; null at the top level. */
  remaining: number | null;
}

export function levelProgress(
  profile: Pick<MyProfile, 'total_xp' | 'level_xp_start' | 'next_level_xp'>,
): LevelProgress {
  const { total_xp, level_xp_start, next_level_xp } = profile;
  if (next_level_xp === null) return { fraction: 1, remaining: null };
  const span = next_level_xp - level_xp_start;
  if (span <= 0) return { fraction: 1, remaining: 0 };
  const fraction = Math.min(1, Math.max(0, (total_xp - level_xp_start) / span));
  return { fraction, remaining: Math.max(0, next_level_xp - total_xp) };
}

/** Level names live in translations (`levels.1` … `levels.5`); clamp unknown levels. */
export function levelKey(level: number): `levels.${1 | 2 | 3 | 4 | 5}` {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.round(level))) as 1 | 2 | 3 | 4 | 5;
  return `levels.${clamped}`;
}
