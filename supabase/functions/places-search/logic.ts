// Pure request/response helpers for places-search (no Deno APIs, so they are easy to test).

export interface SearchRequest {
  query: string;
  language: 'pl' | 'en';
  center: { latitude: number; longitude: number } | null;
}

export interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
}

export interface Place {
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
}

const MIN_QUERY = 2;
const MAX_QUERY = 100;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function parseSearchRequest(body: unknown): SearchRequest | null {
  if (typeof body !== 'object' || body === null) return null;
  const { query, language, lat, lng } = body as Record<string, unknown>;

  if (typeof query !== 'string') return null;
  const trimmed = query.trim();
  if (trimmed.length < MIN_QUERY || trimmed.length > MAX_QUERY) return null;

  if (language !== undefined && language !== 'pl' && language !== 'en') return null;

  let center: SearchRequest['center'] = null;
  if (lat !== undefined || lng !== undefined) {
    if (!isFiniteNumber(lat) || !isFiniteNumber(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    center = { latitude: lat, longitude: lng };
  }

  return { query: trimmed, language: language ?? 'pl', center };
}

export function toPlace(place: GooglePlace): Place | null {
  const latitude = place.location?.latitude;
  const longitude = place.location?.longitude;
  const name = place.displayName?.text;
  if (!place.id || !name || !isFiniteNumber(latitude) || !isFiniteNumber(longitude)) return null;
  return { id: place.id, name, address: place.formattedAddress ?? null, latitude, longitude };
}
