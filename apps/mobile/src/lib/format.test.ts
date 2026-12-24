import {
  addDays,
  APP_TIME_ZONE,
  dayKey,
  dayPart,
  formatCalendarDate,
  formatClockTime,
  formatDayHeading,
  formatDayMonth,
  formatNumber,
  formatTime,
  relativeDay,
} from './format';

describe('formatNumber', () => {
  it('groups thousands with a non-breaking space in Polish, also for four digits', () => {
    expect(formatNumber(1240, 'pl')).toBe('1 240');
    expect(formatNumber(1234567, 'pl')).toBe('1 234 567');
    expect(formatNumber(35, 'pl')).toBe('35');
  });

  it('uses commas in English', () => {
    expect(formatNumber(1240, 'en')).toBe('1,240');
  });
});

describe('dates', () => {
  const evening = new Date(2026, 11, 8, 19, 0); // Tuesday 8 December 2026, 19:00

  it('formats time on a 24-hour clock in both languages', () => {
    expect(formatTime(evening, 'pl')).toBe('19:00');
    expect(formatTime(evening, 'en')).toBe('19:00');
  });

  it('builds a capitalised day heading', () => {
    const saturday = new Date(2026, 11, 12, 10, 0);
    expect(formatDayHeading(saturday, 'pl')).toBe('Sobota 12 grudnia');
    expect(formatDayHeading(saturday, 'en')).toBe('Saturday 12 December');
  });

  it('tells today, tomorrow and later apart by calendar day, not by 24 hours', () => {
    const lateNight = new Date(2026, 11, 8, 23, 30);
    expect(relativeDay(new Date(2026, 11, 8, 8, 0), lateNight)).toBe('today');
    expect(relativeDay(new Date(2026, 11, 9, 0, 30), lateNight)).toBe('tomorrow');
    expect(relativeDay(new Date(2026, 11, 10, 0, 30), lateNight)).toBe('later');
  });

  it('crosses month and year boundaries', () => {
    expect(dayKey(addDays(new Date(2026, 11, 31, 12), 1))).toBe('2027-01-01');
  });

  it('picks the part of the day for the greeting', () => {
    expect(dayPart(new Date(2026, 11, 8, 8))).toBe('morning');
    expect(dayPart(new Date(2026, 11, 8, 14))).toBe('afternoon');
    expect(dayPart(new Date(2026, 11, 8, 19))).toBe('evening');
    expect(dayPart(new Date(2026, 11, 8, 2))).toBe('evening');
  });
});

describe('Lublin clock and Postgres values', () => {
  it('formats a time and day in Europe/Warsaw when asked, whatever the phone zone', () => {
    const lateNewYearsEve = new Date('2026-12-31T23:30:00Z');
    expect(formatTime(lateNewYearsEve, 'pl', APP_TIME_ZONE)).toBe('00:30');
    expect(formatDayMonth(lateNewYearsEve, 'pl', APP_TIME_ZONE)).toBe('1 stycznia');
    expect(formatTime(lateNewYearsEve, 'pl', 'America/New_York')).toBe('18:30');
  });

  it('shows a calendar date the same in every zone', () => {
    expect(formatCalendarDate('2027-01-05', 'pl')).toBe('5 stycznia');
    expect(formatCalendarDate('2027-01-05', 'en')).toBe('5 January');
  });

  it('drops seconds and the leading zero of a wall-clock time', () => {
    expect(formatClockTime('08:00:00')).toBe('8:00');
    expect(formatClockTime('16:30:00')).toBe('16:30');
  });
});
