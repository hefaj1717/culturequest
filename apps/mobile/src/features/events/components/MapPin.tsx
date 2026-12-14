import { View } from 'react-native';

import { useTheme } from '@/theme';
import { LiveDot, Text } from '@/ui';

/** A venue: its short name on a quiet plate, with the accent dot while something is on. */
export function VenuePinView({ label, live }: { label: string; live: boolean }) {
  const { colors, spacing, sizes, radius } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xxs,
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.xxs,
        borderRadius: radius.pill,
        borderWidth: sizes.hairline,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
      }}
    >
      {live ? <LiveDot /> : null}
      <Text variant="caption" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Several venues close together: how many, in a circle. Tapping zooms in. */
export function ClusterPinView({ count }: { count: number }) {
  const { colors, sizes, radius } = useTheme();
  return (
    <View
      style={{
        minWidth: sizes.hitTarget,
        height: sizes.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: sizes.hairline,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
      }}
    >
      <Text variant="label" style={{ fontVariant: ['tabular-nums'] }}>
        {count}
      </Text>
    </View>
  );
}
