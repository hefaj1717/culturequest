import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { ListItem, LiveDot } from '@/ui';

import { isLive } from '../logic';
import type { EventListItem } from '../types';
import { useEventLabels } from '../useEventLabels';
import { EventThumbnail } from './EventThumbnail';

interface EventRowProps {
  event: EventListItem;
  now: Date;
  onPress: (event: EventListItem) => void;
  /** Discover shows the price and XP line and the time only; Home shows the relative day. */
  variant: 'discover' | 'home';
  divider?: boolean;
}

/** Memoized: list rows re-render only when their event, the minute or the handler changes. */
export const EventRow = memo(function EventRow({
  event,
  now,
  onPress,
  variant,
  divider = true,
}: EventRowProps) {
  const { t } = useTranslation();
  const labels = useEventLabels();
  const live = isLive(event, now);
  // Always "[time] · [place]"; while it is on, the start no longer matters: "Trwa do 15:15 · CSK".
  const when = live
    ? t('events.liveUntil', { time: labels.time(event.endsAt) })
    : variant === 'home'
      ? labels.when(event.startsAt, now)
      : labels.time(event.startsAt);
  const subtitle = t('events.place', { when, place: event.venue.name });
  const meta = variant === 'discover' ? labels.meta(event) : undefined;

  return (
    <ListItem
      title={event.title}
      subtitlePrefix={live ? <LiveDot /> : undefined}
      subtitle={subtitle}
      meta={meta}
      accessibilityLabel={[event.title, subtitle, meta].filter(Boolean).join(', ')}
      leading={<EventThumbnail event={event} />}
      onPress={() => onPress(event)}
      divider={divider}
    />
  );
});
