import { useTranslation } from 'react-i18next';

import {
  APP_TIME_ZONE,
  formatCalendarDate,
  formatClockTime,
  formatDayMonth,
  formatTime,
} from '@/lib/format';

import type { RedeemError } from './api';
import { hasWeekdayLimit, weekdayRuns } from './logic';
import { redeemErrorKey } from './redeemLogic';
import type { Reward, RewardAvailability, RewardState } from './types';

const WEEKDAY_KEYS = [
  'rewards.weekday.mon',
  'rewards.weekday.tue',
  'rewards.weekday.wed',
  'rewards.weekday.thu',
  'rewards.weekday.fri',
  'rewards.weekday.sat',
  'rewards.weekday.sun',
] as const;

/** Today's calendar date in Lublin, "2026-12-24" (comparable with Postgres dates). */
export function warsawToday(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Texts for rewards. Dates and hours always on the Lublin clock, whatever the phone's zone. */
export function useRewardLabels() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const weekday = (day: number) => t(WEEKDAY_KEYS[day - 1] ?? WEEKDAY_KEYS[0]);

  /** "pon.–pt. 8:00–11:00", "codziennie 12:00–16:00", "sob.–niedz."; null without limits. */
  const schedule = (a: RewardAvailability): string | null => {
    const days = hasWeekdayLimit(a.days)
      ? weekdayRuns(a.days)
          .map(([start, end]) =>
            start === end
              ? weekday(start)
              : end === start + 1
                ? `${weekday(start)}, ${weekday(end)}`
                : `${weekday(start)}–${weekday(end)}`,
          )
          .join(', ')
      : null;
    const hours =
      a.startTime || a.endTime
        ? t('rewards.timeRange', {
            start: a.startTime ? formatClockTime(a.startTime) : '0:00',
            end: a.endTime ? formatClockTime(a.endTime) : '24:00',
          })
        : null;
    if (!days && !hours) return null;
    return [days ?? t('rewards.everyDay'), hours].filter(Boolean).join(' ');
  };

  /** "2 stycznia, 14:05" on the Lublin clock. */
  const dateTime = (iso: string) => {
    const date = new Date(iso);
    return t('rewards.dateTime', {
      date: formatDayMonth(date, language, APP_TIME_ZONE),
      time: formatTime(date, language, APP_TIME_ZONE),
    });
  };

  const cost = (count: number) => t('rewards.cost', { count });

  /** Starts in the future (Lublin calendar): the date it opens, else null. */
  const opensOn = (reward: Reward, now: Date) =>
    reward.availability.from && reward.availability.from > warsawToday(now)
      ? formatCalendarDate(reward.availability.from, language)
      : null;

  /** Short line for the list row. */
  const listState = (reward: Reward, state: RewardState, now: Date): string => {
    switch (state.kind) {
      case 'activeCode':
        return t('rewards.state.activeCode');
      case 'outOfStock':
        return t('rewards.state.outOfStock');
      case 'cooldown':
        return t('rewards.state.cooldown', { date: dateTime(state.until) });
      case 'missingTokens':
        return t('rewards.state.missing', { count: state.missing });
      case 'closed': {
        const from = opensOn(reward, now);
        if (from) return t('rewards.state.closedFrom', { date: from });
        const hours = schedule(reward.availability);
        return hours
          ? t('rewards.state.closedSchedule', { schedule: hours })
          : t('rewards.state.closed');
      }
      case 'ready':
        return t('rewards.state.ready');
    }
  };

  /** Sentence on the details screen when there is no button (or above "Pokaż kod"). */
  const detailsState = (reward: Reward, state: RewardState, now: Date): string | null => {
    switch (state.kind) {
      case 'activeCode':
        return t('rewards.details.activeCode');
      case 'outOfStock':
        return t('rewards.details.outOfStock');
      case 'cooldown':
        return t('rewards.details.cooldown', { date: dateTime(state.until) });
      case 'missingTokens':
        return t('rewards.details.missing', { count: state.missing });
      case 'closed': {
        const from = opensOn(reward, now);
        if (from) return t('rewards.details.closedFrom', { date: from });
        const hours = schedule(reward.availability);
        return hours
          ? t('rewards.details.closedSchedule', { schedule: hours })
          : t('rewards.details.closed');
      }
      case 'ready':
        return null;
    }
  };

  /** One sentence for anything `redeem_reward_start` refused, or a failed request. */
  const redeemError = (error: RedeemError | null | undefined): string => {
    const key = redeemErrorKey(error?.reason);
    const { availableAt, tokensNeeded } = error?.details ?? {};
    switch (key) {
      case 'cooldown':
        return availableAt
          ? t('rewards.redeemError.cooldown', { date: dateTime(availableAt) })
          : t('rewards.redeemError.cooldownNoDate');
      case 'insufficientTokens':
        return tokensNeeded
          ? t('rewards.redeemError.insufficientTokens', { count: tokensNeeded })
          : t('rewards.redeemError.insufficientTokensNoCount');
      default:
        return t(`rewards.redeemError.${key}`);
    }
  };

  return {
    redeemError,
    schedule,
    cost,
    dateTime,
    listState,
    detailsState,
    calendarDate: (d: string) => formatCalendarDate(d, language),
  };
}
