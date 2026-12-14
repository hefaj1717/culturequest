import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Sheet } from '@/ui';

import type { VenuePin } from '../mapLogic';
import type { EventListItem } from '../types';
import { EventRow } from './EventRow';

interface VenueSheetProps {
  pin: VenuePin | null;
  now: Date;
  onOpen: (event: EventListItem) => void;
  onClose: () => void;
}

/** Bottom sheet over the map: what is on at the tapped place. */
export function VenueSheet({ pin, now, onOpen, onClose }: VenueSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet
      scrollable
      visible={pin !== null}
      onClose={onClose}
      title={pin?.venue.name ?? t('discover.viewMap')}
    >
      <View>
        {pin?.events.map((event, index) => (
          <EventRow
            key={event.id}
            event={event}
            now={now}
            variant="home"
            divider={index < pin.events.length - 1}
            onPress={onOpen}
          />
        ))}
      </View>
    </Sheet>
  );
}
