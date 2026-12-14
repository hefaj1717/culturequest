/** Every stamp in the city, collected or not. */
export interface PassportStamp {
  /** The venue's id: one stamp per venue. */
  id: string;
  venueName: string;
  /** Fits inside the stamp: "CSK", "Teatr NN". */
  shortName: string;
  collectedAt: string | null;
}

/** One entry of the user's own check-in history. */
export interface CheckInHistoryItem {
  id: string;
  /** Null for a check-in at a venue without an event. */
  eventTitle: string | null;
  venueName: string;
  xpEarned: number;
  createdAt: string;
}
