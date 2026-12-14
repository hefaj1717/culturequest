/** What the scanned code points at. The code decides, not the screen the scanner was opened from. */
export interface CheckInTarget {
  kind: 'event' | 'venue';
  id: string;
}

/** A CultureQuest QR code read by the scanner: the target and the raw payload for the RPC. */
export interface ScannedCode {
  target: CheckInTarget;
  payload: string;
}

/** One GPS fix sent with the check-in. Only the distance is stored on the server. */
export interface CheckInLocation {
  latitude: number;
  longitude: number;
  /** Radius in metres (68% confidence), as the OS reports it. */
  accuracy: number;
}

export interface CheckInRequest {
  code: ScannedCode;
  location: CheckInLocation;
}

export interface CompletedQuest {
  id: string;
  title: string;
  xpEarned: number;
  tokensEarned: number;
}

export interface CheckInSuccess {
  checkInId: string;
  target: CheckInTarget;
  /** Null for a venue check-in. */
  eventTitle: string | null;
  venue: { id: string; name: string; shortName: string };
  xpEarned: number;
  tokensEarned: number;
  distanceM: number;
  completedQuests: CompletedQuest[];
  totalXp: number;
  tokens: number;
  level: number;
  previousLevel: number;
}

/**
 * Why a check-in did not happen, as the screens tell it. Server reasons map onto these in
 * `checkInErrorCode`; `noLocation`, `offline` and `generic` come from the phone.
 */
export type CheckInErrorCode =
  | 'notAllowed'
  | 'rateLimited'
  | 'invalidLocation'
  | 'unavailable'
  | 'invalidQr'
  | 'qrExpired'
  | 'notStarted'
  | 'finished'
  | 'lowAccuracy'
  | 'tooFar'
  | 'alreadyCheckedIn'
  | 'noLocation'
  | 'offline'
  | 'generic';

export interface CheckInRejection {
  code: CheckInErrorCode;
  /** The server's reason as sent (`too_far`), for the developer log. */
  reason: string;
  /** Only for `tooFar`. */
  distanceM: number | null;
  /** Only for `lowAccuracy` (the server's rounding of what the phone sent). */
  accuracyM: number | null;
  /** Only for `notStarted`: when the check-in opens (30 min before the start). ISO string. */
  opensAt: string | null;
}
