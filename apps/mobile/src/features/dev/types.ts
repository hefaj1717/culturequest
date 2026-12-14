import type { CheckInTarget } from '../check-in/types';

/** Who may show a rotating QR: admins any, organizers their organization's events and venues. */
export interface QrAccess {
  isAdmin: boolean;
  organizationIds: string[];
}

export interface QrTarget extends CheckInTarget {
  title: string;
  /** Event: "Centrum Spotkania Kultur · 18:00–21:00" is built on screen from these. */
  venueName: string;
  startsAt: string | null;
  endsAt: string | null;
}

export interface QrPayload {
  payload: string;
  /** ISO: when the next 30-second window starts. */
  refreshAt: string;
}
