import type { MyProfile } from './types';

export const MAX_LEVEL = 5;

export interface LevelProgress {
  /** 0–1 within the current level; 1 at the top level. */
  fraction: number;
  /** XP still missing to the next level; null at the top level. */
  remaining: number | null;
}

export function levelProgress(
  profile: Pick<MyProfile, 'totalXp' | 'levelXpStart' | 'nextLevelXp'>,
): LevelProgress {
  const { totalXp, levelXpStart, nextLevelXp } = profile;
  if (nextLevelXp === null) return { fraction: 1, remaining: null };
  const span = nextLevelXp - levelXpStart;
  if (span <= 0) return { fraction: 1, remaining: 0 };
  const fraction = Math.min(1, Math.max(0, (totalXp - levelXpStart) / span));
  return { fraction, remaining: Math.max(0, nextLevelXp - totalXp) };
}

/** Level names live in translations (`levels.1` … `levels.5`); clamp unknown levels. */
export function levelKey(level: number): `levels.${1 | 2 | 3 | 4 | 5}` {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.round(level))) as 1 | 2 | 3 | 4 | 5;
  return `levels.${clamped}`;
}
