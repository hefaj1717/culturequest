import { useTranslation } from 'react-i18next';

import { formatDayHeading, formatDayMonth, formatTime, relativeDay } from '@/lib/format';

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

    /** "Za darmo · +50 XP" */
    meta: (event: EventListItem) =>
      t('events.meta', {
        price:
          event.is_free || event.price_pln === null
            ? t('events.free')
            : t('events.price', { price: event.price_pln }),
        reward: t('events.reward', { xp: event.xp_reward }),
      }),
  };
}
