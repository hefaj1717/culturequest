import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { LiveEventCard } from '@/features/events/components/LiveEventCard';
import type { EventListItem } from '@/features/events/types';
import { useTheme } from '@/theme';
import { SectionHeader } from '@/ui';

interface LiveNowSectionProps {
  events: EventListItem[];
  onOpen: (event: EventListItem) => void;
  onCheckIn: (event: EventListItem) => void;
}

/** One full-width card, or a sideways row with the next card peeking when several are on. */
export function LiveNowSection({ events, onOpen, onCheckIn }: LiveNowSectionProps) {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const { width } = useWindowDimensions();
  const fullWidth = width - spacing.screen * 2;

  if (events.length === 0) return null;

  const [first] = events;
  if (events.length === 1 && first) {
    return (
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title={t('home.now')} />
        <LiveEventCard
          event={first}
          onPress={() => onOpen(first)}
          onCheckIn={() => onCheckIn(first)}
        />
      </View>
    );
  }

  const cardWidth = Math.round(fullWidth * sizes.liveCardPeek);
  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={t('home.now')} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + spacing.sm}
        // Bleed to the screen edges while the first card stays aligned with the margin.
        style={{ marginHorizontal: -spacing.screen }}
        contentContainerStyle={{ paddingHorizontal: spacing.screen, gap: spacing.sm }}
      >
        {events.map((event) => (
          <View key={event.id} style={{ width: cardWidth }}>
            <LiveEventCard
              event={event}
              onPress={() => onOpen(event)}
              onCheckIn={() => onCheckIn(event)}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
