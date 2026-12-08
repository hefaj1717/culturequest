/** Every stamp in the city, collected or not. */
export interface PassportStamp {
  id: string;
  venueName: string;
  /** Fits inside the stamp: "CSK", "Teatr NN". */
  shortName: string;
  collectedAt: string | null;
}

/** One entry of the user's own check-in history. */
export interface CheckInHistoryItem {
  id: string;
  eventTitle: string;
  venueName: string;
  xpEarned: number;
  createdAt: string;
}
