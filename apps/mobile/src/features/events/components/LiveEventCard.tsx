import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Card, Image, LiveIndicator, Text } from '@/ui';

import type { EventListItem } from '../types';
import { useEventLabels } from '../useEventLabels';

interface LiveEventCardProps {
  event: EventListItem;
  onPress: () => void;
  onCheckIn: () => void;
}

/**
 * The big "Teraz" card on Home. Photo and text open the details; the button below is a separate
 * target (not nested), so screen readers reach both. It is the screen's one filled action.
 */
export function LiveEventCard({ event, onPress, onCheckIn }: LiveEventCardProps) {
  const { t } = useTranslation();
  const { spacing, motion } = useTheme();
  const labels = useEventLabels();
  const placeAndEnd = t('home.liveUntil', {
    place: event.venue.name,
    time: labels.time(event.ends_at),
  });

  return (
    <Card flush>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[event.title, t('common.live'), placeAndEnd].join(', ')}
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? motion.pressedOpacity : 1 })}
      >
        <Image
          uri={event.image_url}
          blurhash={event.image_blurhash}
          placeName={event.venue.name}
          accessibilityLabel={event.title}
          style={{ borderRadius: 0 }}
        />
        <View style={{ padding: spacing.md, paddingBottom: 0, gap: spacing.xs }}>
          <LiveIndicator />
          <Text variant="title" numberOfLines={2}>
            {event.title}
          </Text>
          <Text variant="secondary">{placeAndEnd}</Text>
        </View>
      </Pressable>
      <View style={{ padding: spacing.md }}>
        <Button variant="accent" fullWidth haptic label={t('home.imHere')} onPress={onCheckIn} />
      </View>
    </Card>
  );
}
