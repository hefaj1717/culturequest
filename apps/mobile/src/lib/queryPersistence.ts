import type { Query, QueryKey } from '@tanstack/react-query';
import { defaultShouldDehydrateQuery } from '@tanstack/react-query';

/**
 * Only these query roots may be written to disk. Everything else lives in memory only.
 * Keep it to data that is useful offline and harmless if the device is lost.
 */
export const PERSISTED_QUERY_ROOTS = [
  'events',
  'quests',
  'passport',
  'profile',
  'leaderboard',
] as const;

/**
 * Never persisted, even under an allowed root: reward claim codes and anything check-in related.
 * Matches key segments such as 'checkIn', 'check-in', 'check_ins', 'redemption', 'claimCode'.
 */
const FORBIDDEN_SEGMENT = /check[-_]?ins?|redemption|redeem|claim[-_]?code|reward[-_]?code/i;

export function isPersistableQueryKey(queryKey: QueryKey): boolean {
  const [root] = queryKey;
  if (typeof root !== 'string') return false;
  if (!PERSISTED_QUERY_ROOTS.some((allowed) => allowed === root)) return false;
  return !queryKey.some(
    (segment) => typeof segment === 'string' && FORBIDDEN_SEGMENT.test(segment),
  );
}

export function shouldPersistQuery(query: Query): boolean {
  return defaultShouldDehydrateQuery(query) && isPersistableQueryKey(query.queryKey);
}
