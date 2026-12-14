import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatTime } from '@/lib/format';
import { useTheme } from '@/theme';
import { ListItem, Text } from '@/ui';

import type { QrTarget } from '../types';

export interface QrTargetListProps {
  targets: QrTarget[];
  onSelect: (target: QrTarget) => void;
}

/**
 * Events and venues in separate groups: a venue code counts once per person forever, so
 * picking it by mistake looked like "already checked in" on a brand-new test event.
 */
export function QrTargetList({ targets, onSelect }: QrTargetListProps) {
  const { t, i18n } = useTranslation();
  const { spacing } = useTheme();
  const time = (iso: string) => formatTime(new Date(iso), i18n.language);
  const events = targets.filter((target) => target.kind === 'event');
  const venues = targets.filter((target) => target.kind === 'venue');

  const group = (title: string, lead: string, items: QrTarget[]) => (
    <View style={{ gap: spacing.xs }}>
      <Text variant="itemTitle">{title}</Text>
      <Text variant="secondary">{lead}</Text>
      <View>
        {items.map((target) => (
          <ListItem
            key={`${target.kind}:${target.id}`}
            title={target.title}
            subtitle={
              target.startsAt && target.endsAt
                ? t('dev.qr.eventLine', {
                    venue: target.venueName,
                    from: time(target.startsAt),
                    to: time(target.endsAt),
                  })
                : t('dev.qr.venueLine')
            }
            onPress={() => onSelect(target)}
          />
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ gap: spacing.xl }}>
      {events.length > 0 ? group(t('dev.qr.events'), t('dev.qr.eventsLead'), events) : null}
      {venues.length > 0 ? group(t('dev.qr.venues'), t('dev.qr.venuesLead'), venues) : null}
    </View>
  );
}
