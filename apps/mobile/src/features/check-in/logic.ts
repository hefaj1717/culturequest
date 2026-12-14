import type {
  CheckInErrorCode,
  CheckInRejection,
  CheckInSuccess,
  CheckInTarget,
  ScannedCode,
} from './types';

/**
 * Payload made by `private.qr_payload` (migration 0001):
 * `cq1.<e|v>.<uuid>.<30-second window>.<first 32 hex chars of HMAC-SHA256>`.
 * The phone only reads the target; the signature and the window are checked by Postgres.
 */
const PAYLOAD =
  /^cq1\.([ev])\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(\d{1,12})\.([0-9a-f]{32})$/;

/** Null for any code that is not ours (a menu link, a ticket), so the scanner can say so. */
export function parseQrPayload(raw: string): ScannedCode | null {
  const payload = raw.trim();
  const match = PAYLOAD.exec(payload);
  if (!match) return null;
  const [, kind, id] = match;
  if (!id) return null;
  return { target: { kind: kind === 'e' ? 'event' : 'venue', id }, payload };
}

const BY_REASON: Record<string, CheckInErrorCode> = {
  not_allowed: 'notAllowed',
  rate_limited: 'rateLimited',
  invalid_location: 'invalidLocation',
  event_unavailable: 'unavailable',
  venue_unavailable: 'unavailable',
  invalid_qr: 'invalidQr',
  qr_expired: 'qrExpired',
  event_not_started: 'notStarted',
  event_finished: 'finished',
  low_accuracy: 'lowAccuracy',
  too_far: 'tooFar',
  already_checked_in: 'alreadyCheckedIn',
};

export function checkInErrorCode(reason: string | null | undefined): CheckInErrorCode {
  return (reason && BY_REASON[reason]) || 'generic';
}

/** Above this accuracy (metres) the server answers `low_accuracy`; mirrors 0001's setting. */
export const MAX_ACCURACY_M = 100;

/** "Za daleko" also names the GPS accuracy when it was this poor: a hint for field tests. */
export const POOR_ACCURACY_M = 30;

export function isPoorAccuracy(accuracyM: number): boolean {
  return accuracyM > POOR_ACCURACY_M;
}

export function isLevelUp(result: Pick<CheckInSuccess, 'level' | 'previousLevel'>): boolean {
  return result.level > result.previousLevel;
}

/** The scanner was opened from one event but the code is for another target. */
export function isOtherTarget(
  result: Pick<CheckInSuccess, 'target'>,
  openedFromEventId: string | null,
): boolean {
  return (
    openedFromEventId !== null &&
    (result.target.kind !== 'event' || result.target.id !== openedFromEventId)
  );
}

/** Problems the user can fix on the spot get "Zeskanuj ponownie"; the rest only close. */
const CLOSE_ONLY: ReadonlySet<CheckInErrorCode> = new Set([
  'notStarted',
  'finished',
  'unavailable',
  'alreadyCheckedIn',
  'notAllowed',
  'rateLimited',
]);

/** "Already checked in" is said differently for an event and for a venue. */
type RejectionKey =
  | `checkIn.errors.${Exclude<CheckInErrorCode, 'alreadyCheckedIn'>}`
  | 'checkIn.errors.alreadyCheckedInEvent'
  | 'checkIn.errors.alreadyCheckedInVenue';

export interface RejectionCopy {
  key: RejectionKey;
  /** Add the GPS accuracy line ("za daleko" with a poor reading: a hint for field tests). */
  accuracyNote: boolean;
  canScanAgain: boolean;
}

export function rejectionCopy(
  rejection: Pick<CheckInRejection, 'code'>,
  sentAccuracyM: number | null,
  targetKind: CheckInTarget['kind'],
): RejectionCopy {
  const key: RejectionKey =
    rejection.code === 'alreadyCheckedIn'
      ? targetKind === 'event'
        ? 'checkIn.errors.alreadyCheckedInEvent'
        : 'checkIn.errors.alreadyCheckedInVenue'
      : `checkIn.errors.${rejection.code}`;
  return {
    key,
    accuracyNote:
      rejection.code === 'tooFar' && sentAccuracyM !== null && isPoorAccuracy(sentAccuracyM),
    canScanAgain: !CLOSE_ONLY.has(rejection.code),
  };
}
