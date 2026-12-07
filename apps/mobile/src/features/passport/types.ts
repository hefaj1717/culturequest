/** Row of the planned `my_passport` view: every stamp in the city, collected or not. */
export interface PassportStamp {
  id: string;
  venue_name: string;
  /** Fits inside the stamp: "CSK", "Teatr NN". */
  short_name: string;
  collected_at: string | null;
}

/** Row of the user's own check-in history (event and venue joined). */
export interface CheckInHistoryItem {
  id: string;
  event_title: string;
  venue_name: string;
  xp_earned: number;
  created_at: string;
}
