import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { LiveEventCard } from '@/features/events/components/LiveEventCard';
import type { EventListItem } from '@/features/events/types';
import { useTheme } from '@/theme';
import { SectionHeader, Text } from '@/ui';

interface LiveNowSectionProps {
  events: EventListItem[];
  onOpen: (event: EventListItem) => void;
  onCheckIn: (event: EventListItem) => void;
}

/**
 * The first live event as the big card with the screen's one filled action. Any others are
 * quiet one-line rows under it ("Trwa też: …") that only open the details – no second button.
 */
export function LiveNowSection({ events, onOpen, onCheckIn }: LiveNowSectionProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [first, ...others] = events;

  if (!first) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={t('home.now')} />
      <LiveEventCard
        event={first}
        onPress={() => onOpen(first)}
        onCheckIn={() => onCheckIn(first)}
      />
      {others.length > 0 ? (
        <View>
          {others.map((event) => (
            <AlsoLiveRow key={event.id} event={event} onPress={() => onOpen(event)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function AlsoLiveRow({ event, onPress }: { event: EventListItem; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, spacing, sizes, motion } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.alsoLiveLabel', { title: event.title, place: event.venue.name })}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.hitTarget,
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: sizes.hairline,
        borderBottomColor: colors.border,
        opacity: pressed ? motion.pressedOpacity : 1,
      })}
    >
      <Text variant="body" numberOfLines={2}>
        <Text variant="body" color="textSecondary">
          {t('home.alsoLive')}{' '}
        </Text>
        {event.title}
        <Text variant="body" color="textSecondary">
          {' · '}
          {event.venue.name}
        </Text>
      </Text>
    </Pressable>
  );
}
