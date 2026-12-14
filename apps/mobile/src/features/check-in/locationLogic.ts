import type { CheckInLocation } from './types';

/**
 * Where the location permission stands, in the terms the check-in screens need:
 * - `undetermined`: never asked; explain first, then show the system prompt,
 * - `denied`: refused, but the system prompt can still be shown again,
 * - `blocked`: refused for good; only the phone's settings can change it,
 * - `approximate`: granted, but only coarse location (iOS "Dokładna lokalizacja" off, Android
 *   "Przybliżona"). Kilometres off, so the server would answer `low_accuracy`.
 */
export type LocationAccess = 'granted' | 'approximate' | 'undetermined' | 'denied' | 'blocked';

/** The parts of `LocationPermissionResponse` (expo-location) this decision needs. */
export interface LocationPermissionState {
  status: 'granted' | 'denied' | 'undetermined';
  canAskAgain: boolean;
  ios?: { accuracy: 'full' | 'reduced' };
  android?: { accuracy: 'fine' | 'coarse' | 'none' };
}

export function toLocationAccess(permission: LocationPermissionState): LocationAccess {
  if (permission.status === 'granted') {
    const coarse =
      permission.ios?.accuracy === 'reduced' || permission.android?.accuracy === 'coarse';
    return coarse ? 'approximate' : 'granted';
  }
  if (permission.status === 'undetermined') return 'undetermined';
  return permission.canAskAgain ? 'denied' : 'blocked';
}

export interface LocationFix extends CheckInLocation {
  /** Epoch milliseconds of the reading. */
  timestamp: number;
}

/** Older readings are ignored: the user may have walked up to the door since. */
export const FIX_MAX_AGE_MS = 30_000;
/** Good enough to send at once. The server accepts up to 100 m; closer to the truth is fairer. */
export const GOOD_ACCURACY_M = 25;
/** After a scan, wait this long for a good reading before sending the best one there is. */
export const FIX_WAIT_MS = 8_000;

/** The most accurate fresh reading; among equally accurate ones, the newest. */
export function pickBestFix(fixes: readonly LocationFix[], now: number): LocationFix | null {
  let best: LocationFix | null = null;
  for (const fix of fixes) {
    if (now - fix.timestamp > FIX_MAX_AGE_MS) continue;
    if (
      !best ||
      fix.accuracy < best.accuracy ||
      (fix.accuracy === best.accuracy && fix.timestamp > best.timestamp)
    ) {
      best = fix;
    }
  }
  return best;
}

export function isGoodFix(fix: LocationFix | null): boolean {
  return fix !== null && fix.accuracy <= GOOD_ACCURACY_M;
}

/**
 * Collects GPS readings while the scanner is open, so a reading is usually ready by the time
 * a code is scanned. `waitForFix` resolves with the best fresh reading as soon as it is good,
 * or after `timeoutMs` with whatever is best then (null when there is none at all).
 */
export class FixCollector {
  private fixes: LocationFix[] = [];
  private waiters = new Set<() => void>();

  constructor(private readonly now: () => number = Date.now) {}

  add(fix: LocationFix): void {
    this.fixes = [...this.fixes.filter((f) => this.now() - f.timestamp <= FIX_MAX_AGE_MS), fix];
    for (const wake of this.waiters) wake();
  }

  best(): LocationFix | null {
    return pickBestFix(this.fixes, this.now());
  }

  waitForFix(timeoutMs: number = FIX_WAIT_MS): Promise<LocationFix | null> {
    const ready = this.best();
    if (isGoodFix(ready)) return Promise.resolve(ready);
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        this.waiters.delete(check);
        resolve(this.best());
      };
      const check = () => {
        if (isGoodFix(this.best())) finish();
      };
      const timer = setTimeout(finish, timeoutMs);
      this.waiters.add(check);
    });
  }
}
