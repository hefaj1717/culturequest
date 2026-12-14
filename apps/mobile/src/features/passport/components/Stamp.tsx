import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDayMonth } from '@/lib/format';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { PassportStamp } from '../types';

/**
 * Placeholder stamp until the illustrated ones (Brama Krakowska, Zamek, Teatr NN) are drawn:
 * an 84 px circle with a 1.5 px outline. Collected = `primary` ring on `surfaceAlt` with the
 * date underneath; missing = `border` ring, no fill.
 */
export function Stamp({ stamp }: { stamp: PassportStamp }) {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius, sizes, typography } = useTheme();
  const collected = stamp.collectedAt !== null;
  const date = stamp.collectedAt
    ? formatDayMonth(new Date(stamp.collectedAt), i18n.language)
    : null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        date
          ? t('profile.stampCollected', { place: stamp.venueName, date })
          : t('profile.stampMissing', { place: stamp.venueName })
      }
      style={[styles.cell, { width: sizes.stamp, gap: spacing.xs }]}
    >
      <View
        style={[
          styles.circle,
          {
            width: sizes.stamp,
            height: sizes.stamp,
            borderRadius: radius.pill,
            padding: spacing.xs,
            borderWidth: sizes.stampBorder,
            borderColor: collected ? colors.primary : colors.border,
            backgroundColor: collected ? colors.surfaceAlt : 'transparent',
          },
        ]}
      >
        <Text
          variant="caption"
          color={collected ? 'text' : 'textSecondary'}
          align="center"
          numberOfLines={3}
        >
          {stamp.shortName}
        </Text>
      </View>
      {/* Never shorter than one line, so rows stay aligned; "30 października" may wrap. */}
      <Text
        variant="caption"
        color="textSecondary"
        align="center"
        numberOfLines={2}
        style={{ minHeight: typography.caption.lineHeight }}
      >
        {date ?? ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
});
