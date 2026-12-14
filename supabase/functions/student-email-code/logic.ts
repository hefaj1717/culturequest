// Pure helpers for student-email-code (no Deno APIs, so they are easy to test).

export type Language = 'pl' | 'en';

export interface CodeRequest {
  studentEmail: string;
  language: Language;
}

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

const MAX_EMAIL = 254;

export function parseCodeRequest(body: unknown): CodeRequest | null {
  if (typeof body !== 'object' || body === null) return null;
  const { studentEmail, language } = body as Record<string, unknown>;
  if (typeof studentEmail !== 'string') return null;
  const email = studentEmail.trim();
  if (email.length < 3 || email.length > MAX_EMAIL || !email.includes('@')) return null;
  if (language !== undefined && language !== 'pl' && language !== 'en') return null;
  return { studentEmail: email, language: language ?? 'pl' };
}

/** HTTP status for each refusal of public.issue_student_email_code(). */
export function statusForError(error: string): number {
  switch (error) {
    case 'rate_limited':
      return 429;
    case 'email_taken':
    case 'already_verified':
      return 409;
    case 'not_allowed':
      return 403;
    default:
      return 400;
  }
}

export function buildCodeMail(to: string, code: string, language: Language): Mail {
  if (language === 'en') {
    return {
      to,
      subject: `${code} – your CultureQuest code`,
      text:
        `Your code: ${code}\n\n` +
        'Enter it in the CultureQuest app to confirm that you study at this university. ' +
        'The code is valid for 15 minutes.\n\n' +
        'If you did not ask for it, ignore this e-mail.',
    };
  }
  return {
    to,
    subject: `${code} – kod do CultureQuest`,
    text:
      `Twój kod: ${code}\n\n` +
      'Wpisz go w aplikacji CultureQuest, żeby potwierdzić, że studiujesz na tej uczelni. ' +
      'Kod jest ważny 15 minut.\n\n' +
      'Jeśli to nie Ty, zignoruj tę wiadomość.',
  };
}

/** Body for Mailpit's send API (local development: the mail lands in Mailpit, port 54324). */
export function toMailpitMessage(mail: Mail, from: string) {
  return {
    From: { Email: from, Name: 'CultureQuest' },
    To: [{ Email: mail.to }],
    Subject: mail.subject,
    Text: mail.text,
  };
}
