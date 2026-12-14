// places-search: a signed-in proxy to Google Places Text Search (New).
//
// The Google key lives only here (secret GOOGLE_PLACES_API_KEY), never in the app.
// Every call must carry the user's JWT; the quota (per user, per minute) is enforced by
// public.consume_places_search_quota() in Postgres, so it holds across function instances.
//
// Request:  POST { "query": "Teatr Stary", "language": "pl", "lat": 51.25, "lng": 22.57 }
// Response: 200 { "places": [{ id, name, address, latitude, longitude }] }
//           400 invalid_request, 401 not_authenticated, 429 rate_limited, 502/503 upstream errors.

import { createClient } from 'jsr:@supabase/supabase-js@2';

import { parseSearchRequest, toPlace, type GooglePlace } from './logic.ts';

const GOOGLE_URL = 'https://places.googleapis.com/v1/places:searchText';
const FIELD_MASK = 'places.id,places.displayName,places.formattedAddress,places.location';
// Lublin; results are biased towards the pilot city when the caller sends no position.
const DEFAULT_CENTER = { latitude: 51.2465, longitude: 22.5684 };
const BIAS_RADIUS_M = 20000;
const MAX_RESULTS = 10;
const UPSTREAM_TIMEOUT_MS = 8000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, 405);
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return json({ error: 'not_authenticated' }, 401);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: 'not_authenticated' }, 401);
  }

  const { data: allowed, error: quotaError } = await supabase.rpc('consume_places_search_quota');
  if (quotaError) {
    return json({ error: 'quota_check_failed' }, 500);
  }
  if (allowed !== true) {
    return json({ error: 'rate_limited' }, 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }
  const request = parseSearchRequest(body);
  if (!request) {
    return json({ error: 'invalid_request' }, 400);
  }

  const apiKey = Deno.env.get('GOOGLE_PLACES_API_KEY');
  if (!apiKey) {
    return json({ error: 'not_configured' }, 503);
  }

  let upstream: Response;
  try {
    upstream = await fetch(GOOGLE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: request.query,
        languageCode: request.language,
        maxResultCount: MAX_RESULTS,
        locationBias: {
          circle: {
            center: request.center ?? DEFAULT_CENTER,
            radius: BIAS_RADIUS_M,
          },
        },
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return json({ error: 'upstream_unavailable' }, 502);
  }
  if (!upstream.ok) {
    return json({ error: 'upstream_error' }, 502);
  }

  const result = (await upstream.json()) as { places?: GooglePlace[] };
  const places = (result.places ?? []).map(toPlace).filter((place) => place !== null);
  return json({ places });
});
