import { useTranslation } from 'react-i18next';

import { dayKey, formatDayHeading, formatDayMonth, formatTime, relativeDay } from '@/lib/format';

import type { EventListItem } from './types';

/** Human strings for event rows, shared by Home and Discover. */
export function useEventLabels() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  return {
    time: (iso: string) => formatTime(new Date(iso), language),

    /** "jutro 19:00" / "dziś 19:00" / "12 grudnia, 19:00" */
    when: (iso: string, now: Date) => {
      const date = new Date(iso);
      const time = formatTime(date, language);
      const day = relativeDay(date, now);
      if (day === 'later')
        return t('events.when.later', { date: formatDayMonth(date, language), time });
      return t(`events.when.${day}`, { time });
    },

    /** "Dziś" / "Jutro" / "Sobota 12 grudnia" */
    dayHeading: (date: Date, now: Date) => {
      const day = relativeDay(date, now);
      return day === 'later' ? formatDayHeading(date, language) : t(`events.day.${day}`);
    },

    /** "Sobota 12 grudnia, 19:00–21:30"; several days: "12 grudnia, 10:00 – 14 grudnia, 18:00" */
    dateRange: (event: Pick<EventListItem, 'startsAt' | 'endsAt'>) => {
      const start = new Date(event.startsAt);
      const end = new Date(event.endsAt);
      if (dayKey(start) === dayKey(end)) {
        return t('events.details.dateSameDay', {
          day: formatDayHeading(start, language),
          start: formatTime(start, language),
          end: formatTime(end, language),
        });
      }
      return t('events.details.dateMultiDay', {
        startDay: formatDayMonth(start, language),
        start: formatTime(start, language),
        endDay: formatDayMonth(end, language),
        end: formatTime(end, language),
      });
    },

    /** "Po polsku i angielsku"; null for events without words (music). */
    languages: (codes: string[]) => {
      const names = codes.map((code) =>
        t(`events.details.languageNames.${code}`, { defaultValue: code.toUpperCase() }),
      );
      if (names.length === 0) return null;
      const last = names[names.length - 1] ?? '';
      const list =
        names.length === 1
          ? last
          : t('events.details.listAnd', { items: names.slice(0, -1).join(', '), last });
      return t('events.details.languages', { list });
    },

    /** "Wstęp wolny" / "Bilety: 25 zł" */
    price: (event: Pick<EventListItem, 'isFree' | 'pricePln'>) =>
      event.isFree || event.pricePln === null
        ? t('events.details.free')
        : t('events.details.price', { price: event.pricePln }),

    /** "Za darmo · +50 XP" */
    meta: (event: EventListItem) =>
      t('events.meta', {
        price:
          event.isFree || event.pricePln === null
            ? t('events.free')
            : t('events.price', { price: event.pricePln }),
        reward: t('events.reward', { xp: event.xpReward }),
      }),
  };
}
