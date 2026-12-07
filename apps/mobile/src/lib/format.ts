/**
 * Locale-aware formatting. We pass the i18next language ('pl' | 'en') and map it to a locale
 * that keeps the 24-hour clock in both languages – the app is about Lublin.
 */
const NBSP = ' ';

export function localeFor(language: string): string {
  return language.startsWith('en') ? 'en-GB' : 'pl-PL';
}

/** "19:00" */
export function formatTime(date: Date, language: string): string {
  return new Intl.DateTimeFormat(localeFor(language), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

/** "12 grudnia" / "12 December" */
export function formatDayMonth(date: Date, language: string): string {
  return new Intl.DateTimeFormat(localeFor(language), { day: 'numeric', month: 'long' }).format(
    date,
  );
}

/** "Sobota 12 grudnia" / "Saturday 12 December" – used as a day heading. */
export function formatDayHeading(date: Date, language: string): string {
  const weekday = new Intl.DateTimeFormat(localeFor(language), { weekday: 'long' }).format(date);
  const heading = `${weekday} ${formatDayMonth(date, language)}`;
  return heading.charAt(0).toLocaleUpperCase(localeFor(language)) + heading.slice(1);
}

/**
 * "1 240" (PL, non-breaking space) / "1,240" (EN). Polish Intl skips grouping for four digits,
 * but the design shows "1 240 XP", so we group by hand.
 */
export function formatNumber(value: number, language: string): string {
  const separator = language.startsWith('en') ? ',' : NBSP;
  const sign = value < 0 ? '-' : '';
  const digits = Math.abs(Math.round(value)).toString();
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Local calendar day, e.g. "2026-12-08". */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type RelativeDay = 'today' | 'tomorrow' | 'later';

export function relativeDay(date: Date, now: Date): RelativeDay {
  const key = dayKey(date);
  if (key === dayKey(now)) return 'today';
  if (key === dayKey(addDays(now, 1))) return 'tomorrow';
  return 'later';
}

export type DayPart = 'morning' | 'afternoon' | 'evening';

/** 5–12 morning, 12–18 afternoon, otherwise evening ("Dobry wieczór" also late at night). */
export function dayPart(date: Date): DayPart {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}
