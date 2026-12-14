// student-email-code: e-mails a 6-digit code that proves the student e-mail (stage 3).
//
// The code is created by public.issue_student_email_code(), which only service_role may call:
// the app must never see the code, otherwise it would prove nothing about the mailbox. This
// function takes the user id from the verified JWT, so a user can request codes only for
// themselves. Limits (3 codes per hour, e-mail domain, one account per e-mail) live in Postgres.
//
// Request:  POST { "studentEmail": "jan@umcs.pl", "language": "pl" }   (user's JWT required)
// Response: 200 { "studentEmail": "...", "expiresAt": "..." }
//           400 invalid_request | invalid_email | email_domain_mismatch | no_university,
//           401 not_authenticated, 403 not_allowed, 409 email_taken | already_verified,
//           429 rate_limited, 502 mail_failed, 503 mail_not_configured.
//
// Mail: MAILPIT_URL (set locally in supabase/config.toml → [edge_runtime.secrets]). A production provider is still
// to be chosen (docs/PLAN.md, stage 3) – until then the cloud returns mail_not_configured.

import { createClient } from 'jsr:@supabase/supabase-js@2';

import {
  buildCodeMail,
  parseCodeRequest,
  statusForError,
  toMailpitMessage,
  type Mail,
} from './logic.ts';

const MAIL_TIMEOUT_MS = 8000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sendMail(mail: Mail): Promise<'sent' | 'failed' | 'not_configured'> {
  const mailpitUrl = Deno.env.get('MAILPIT_URL');
  if (!mailpitUrl) return 'not_configured';
  const from = Deno.env.get('MAIL_FROM') ?? 'no-reply@culturequest.local';
  try {
    const response = await fetch(`${mailpitUrl}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toMailpitMessage(mail, from)),
      signal: AbortSignal.timeout(MAIL_TIMEOUT_MS),
    });
    return response.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, 405);
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return json({ error: 'not_authenticated' }, 401);
  }

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await asUser.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: 'not_authenticated' }, 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }
  const request = parseCodeRequest(body);
  if (!request) {
    return json({ error: 'invalid_request' }, 400);
  }

  const asService = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await asService.rpc('issue_student_email_code', {
    p_user_id: userData.user.id,
    p_student_email: request.studentEmail,
  });
  if (error || typeof data !== 'object' || data === null) {
    return json({ error: 'code_failed' }, 500);
  }
  const result = data as {
    success: boolean;
    error?: string;
    code?: string;
    student_email?: string;
    expires_at?: string;
  };
  if (!result.success || !result.code || !result.student_email) {
    const reason = result.error ?? 'code_failed';
    return json({ error: reason }, statusForError(reason));
  }

  const sent = await sendMail(buildCodeMail(result.student_email, result.code, request.language));
  if (sent === 'not_configured') return json({ error: 'mail_not_configured' }, 503);
  if (sent === 'failed') return json({ error: 'mail_failed' }, 502);

  return json({ studentEmail: result.student_email, expiresAt: result.expires_at });
});
