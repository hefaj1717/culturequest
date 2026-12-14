import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatTime } from '@/lib/format';
import { ListItem } from '@/ui';

import type { QrTarget } from '../types';

export interface QrTargetListProps {
  targets: QrTarget[];
  onSelect: (target: QrTarget) => void;
}

/** Events around now first, then venues (codes for check-ins without an event). */
export function QrTargetList({ targets, onSelect }: QrTargetListProps) {
  const { t, i18n } = useTranslation();
  const time = (iso: string) => formatTime(new Date(iso), i18n.language);

  return (
    <View>
      {targets.map((target) => (
        <ListItem
          key={`${target.kind}:${target.id}`}
          title={target.title}
          subtitle={
            target.kind === 'event' && target.startsAt && target.endsAt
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
  );
}
