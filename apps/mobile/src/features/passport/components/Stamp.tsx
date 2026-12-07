import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDayMonth } from '@/lib/format';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { PassportStamp } from '../types';

/**
 * Placeholder stamp until the illustrated ones (Brama Krakowska, Zamek, Teatr NN) are drawn:
 * collected = solid ring in `primary` on `surfaceAlt`, missing = faint outline.
 */
export function Stamp({ stamp }: { stamp: PassportStamp }) {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius, sizes, typography } = useTheme();
  const collected = stamp.collected_at !== null;
  const date = stamp.collected_at
    ? formatDayMonth(new Date(stamp.collected_at), i18n.language)
    : null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        date
          ? t('profile.stampCollected', { place: stamp.venue_name, date })
          : t('profile.stampMissing', { place: stamp.venue_name })
      }
      style={[styles.cell, { gap: spacing.xs }]}
    >
      <View
        style={[
          styles.circle,
          {
            borderRadius: radius.pill,
            padding: spacing.xs,
            borderWidth: collected ? sizes.hairline * 2 : sizes.hairline,
            borderColor: collected ? colors.primary : colors.border,
            borderStyle: collected ? 'solid' : 'dashed',
            backgroundColor: collected ? colors.surfaceAlt : 'transparent',
          },
        ]}
      >
        <Text
          variant="caption"
          color={collected ? 'text' : 'textMuted'}
          align="center"
          numberOfLines={3}
        >
          {stamp.short_name}
        </Text>
      </View>
      {/* Same height with or without a date, so rows stay aligned. */}
      <Text
        variant="caption"
        align="center"
        numberOfLines={1}
        style={{ minHeight: typography.caption.lineHeight }}
      >
        {date ?? ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center' },
  circle: { width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
});
