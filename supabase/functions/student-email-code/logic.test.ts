// Run: deno test supabase/functions/student-email-code
// Without a local Deno: docker run --rm -v "$PWD/supabase/functions":/fns -w /fns denoland/deno:2.1.4 deno test student-email-code
import { assert, assertEquals } from 'jsr:@std/assert@1';

import { buildCodeMail, parseCodeRequest, statusForError, toMailpitMessage } from './logic.ts';

Deno.test('parseCodeRequest trims the e-mail and defaults to Polish', () => {
  assertEquals(parseCodeRequest({ studentEmail: ' jan@umcs.pl ' }), {
    studentEmail: 'jan@umcs.pl',
    language: 'pl',
  });
  assertEquals(parseCodeRequest({ studentEmail: 'jan@umcs.pl', language: 'en' })?.language, 'en');
});

Deno.test('parseCodeRequest rejects bad input', () => {
  for (const body of [
    null,
    'jan@umcs.pl',
    {},
    { studentEmail: 42 },
    { studentEmail: 'no-at-sign' },
    { studentEmail: `${'a'.repeat(250)}@umcs.pl` },
    { studentEmail: 'jan@umcs.pl', language: 'de' },
  ]) {
    assertEquals(parseCodeRequest(body), null, JSON.stringify(body));
  }
});

Deno.test('statusForError maps refusals to HTTP statuses', () => {
  assertEquals(statusForError('rate_limited'), 429);
  assertEquals(statusForError('email_taken'), 409);
  assertEquals(statusForError('already_verified'), 409);
  assertEquals(statusForError('not_allowed'), 403);
  assertEquals(statusForError('email_domain_mismatch'), 400);
});

Deno.test('buildCodeMail puts the code in the subject and the text, in both languages', () => {
  const pl = buildCodeMail('jan@umcs.pl', '042137', 'pl');
  assertEquals(pl.to, 'jan@umcs.pl');
  assert(pl.subject.startsWith('042137'));
  assert(pl.text.includes('Twój kod: 042137'));
  assert(pl.text.includes('15 minut'));
  const en = buildCodeMail('jan@umcs.pl', '042137', 'en');
  assert(en.text.includes('Your code: 042137'));
});

Deno.test('toMailpitMessage builds the send API body', () => {
  assertEquals(toMailpitMessage({ to: 'a@b.pl', subject: 'S', text: 'T' }, 'no-reply@x.pl'), {
    From: { Email: 'no-reply@x.pl', Name: 'CultureQuest' },
    To: [{ Email: 'a@b.pl' }],
    Subject: 'S',
    Text: 'T',
  });
});
