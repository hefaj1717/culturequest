import { create } from 'zustand';

import type { CheckInTarget } from './types';

/**
 * The last check-in attempts with the numbers that matter in a field test (result, distance,
 * accuracy). Development builds only, in memory only: it holds no coordinates, but anything
 * check-in related stays off the disk.
 */
export interface CheckInAttempt {
  at: string;
  target: CheckInTarget;
  /** `ok` or the server's reason (`too_far`), or `network` / `unexpected` from the phone. */
  result: string;
  /** From the server: every success and `too_far`. */
  distanceM: number | null;
  /** What the phone sent. */
  accuracyM: number;
}

export const DEV_LOG_LIMIT = 30;

interface CheckInDevLogState {
  attempts: CheckInAttempt[];
  record: (attempt: CheckInAttempt) => void;
  clear: () => void;
}

export const useCheckInDevLog = create<CheckInDevLogState>((set) => ({
  attempts: [],
  record: (attempt) =>
    set((state) => ({ attempts: [attempt, ...state.attempts].slice(0, DEV_LOG_LIMIT) })),
  clear: () => set({ attempts: [] }),
}));

export function recordCheckInAttempt(attempt: CheckInAttempt, enabled: boolean = __DEV__): void {
  if (enabled) useCheckInDevLog.getState().record(attempt);
}

/** Plain text for "Udostępnij": one line per attempt, newest first. */
export function formatCheckInLog(attempts: CheckInAttempt[]): string {
  return attempts
    .map((attempt) =>
      [
        attempt.at,
        `${attempt.target.kind}:${attempt.target.id}`,
        attempt.result,
        `distance=${attempt.distanceM ?? '-'}m`,
        `accuracy=${Math.round(attempt.accuracyM)}m`,
      ].join(' '),
    )
    .join('\n');
}
