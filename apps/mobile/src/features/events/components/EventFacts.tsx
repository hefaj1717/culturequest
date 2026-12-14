import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { EventListItem } from '../types';
import { useEventLabels } from '../useEventLabels';

interface EventFactsProps {
  event: EventListItem;
  onDirections: () => void;
}

/** One fact per line: when, where (opens directions), price, language, reward. */
export function EventFacts({ event, onDirections }: EventFactsProps) {
  const { t } = useTranslation();
  const { spacing, sizes, colors, motion } = useTheme();
  const labels = useEventLabels();
  const place = [event.venue.name, event.venue.address].filter(Boolean).join(', ');
  const languages = labels.languages(event.languages);

  return (
    <View
      style={{
        gap: spacing.xs,
        paddingVertical: spacing.md,
        borderTopWidth: sizes.hairline,
        borderBottomWidth: sizes.hairline,
        borderColor: colors.border,
      }}
    >
      <Text variant="body">{labels.dateRange(event)}</Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('events.details.directionsLabel', { place })}
        onPress={onDirections}
        hitSlop={spacing.xs}
        style={({ pressed }) => ({
          minHeight: sizes.hitTarget,
          justifyContent: 'center',
          opacity: pressed ? motion.pressedOpacity : 1,
        })}
      >
        <Text variant="body" color="primary">
          {place}
        </Text>
      </Pressable>
      <Text variant="body">{labels.price(event)}</Text>
      {languages ? <Text variant="body">{languages}</Text> : null}
      <Text variant="body">{t('events.details.reward', { xp: event.xpReward })}</Text>
    </View>
  );
}
