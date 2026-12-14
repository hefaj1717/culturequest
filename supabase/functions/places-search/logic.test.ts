// Run: deno test supabase/functions/places-search
// Without a local Deno: docker run --rm -v "$PWD/supabase/functions":/fns -w /fns denoland/deno:2.1.4 deno test places-search
import { assertEquals } from 'jsr:@std/assert@1';

import { parseSearchRequest, toPlace } from './logic.ts';

Deno.test('parseSearchRequest accepts a query with defaults', () => {
  assertEquals(parseSearchRequest({ query: '  Teatr Stary ' }), {
    query: 'Teatr Stary',
    language: 'pl',
    center: null,
  });
});

Deno.test('parseSearchRequest keeps language and position', () => {
  assertEquals(parseSearchRequest({ query: 'Zamek', language: 'en', lat: 51.25, lng: 22.57 }), {
    query: 'Zamek',
    language: 'en',
    center: { latitude: 51.25, longitude: 22.57 },
  });
});

Deno.test('parseSearchRequest rejects bad input', () => {
  for (const body of [
    null,
    'Teatr',
    {},
    { query: 'x' },
    { query: 'a'.repeat(101) },
    { query: 'Teatr', language: 'de' },
    { query: 'Teatr', lat: 51 },
    { query: 'Teatr', lat: 91, lng: 0 },
    { query: 'Teatr', lat: '51', lng: '22' },
  ]) {
    assertEquals(parseSearchRequest(body), null, JSON.stringify(body));
  }
});

Deno.test('toPlace maps Google fields and drops incomplete places', () => {
  assertEquals(
    toPlace({
      id: 'abc',
      displayName: { text: 'Teatr Stary' },
      formattedAddress: 'Jezuicka 18, Lublin',
      location: { latitude: 51.247, longitude: 22.5674 },
    }),
    {
      id: 'abc',
      name: 'Teatr Stary',
      address: 'Jezuicka 18, Lublin',
      latitude: 51.247,
      longitude: 22.5674,
    },
  );
  assertEquals(toPlace({ id: 'abc', displayName: { text: 'No location' } }), null);
  assertEquals(
    toPlace({ displayName: { text: 'No id' }, location: { latitude: 1, longitude: 1 } }),
    null,
  );
});
