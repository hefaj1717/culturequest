import { useTranslation } from 'react-i18next';

import { ListItem, LiveIndicator } from '@/ui';

import { isLive } from '../logic';
import type { EventListItem } from '../types';
import { useEventLabels } from '../useEventLabels';
import { EventThumbnail } from './EventThumbnail';

interface EventRowProps {
  event: EventListItem;
  now: Date;
  onPress: () => void;
  /** Discover shows the price and XP line and the time only; Home shows the relative day. */
  variant: 'discover' | 'home';
  divider?: boolean;
}

export function EventRow({ event, now, onPress, variant, divider = true }: EventRowProps) {
  const { t } = useTranslation();
  const labels = useEventLabels();
  const live = isLive(event, now);
  const when =
    variant === 'home' ? labels.when(event.starts_at, now) : labels.time(event.starts_at);
  const subtitle = live ? event.venue.name : t('events.place', { when, place: event.venue.name });
  const meta = variant === 'discover' ? labels.meta(event) : undefined;

  return (
    <ListItem
      title={event.title}
      // While it is on, the start time no longer matters – "Trwa · CSK".
      subtitlePrefix={live ? <LiveIndicator /> : undefined}
      subtitle={subtitle}
      meta={meta}
      accessibilityLabel={[event.title, live ? t('common.live') : null, subtitle, meta]
        .filter(Boolean)
        .join(', ')}
      leading={<EventThumbnail event={event} />}
      onPress={onPress}
      divider={divider}
    />
  );
}
