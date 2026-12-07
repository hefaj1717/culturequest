import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Skeleton } from '@/ui';

/** Same footprint as EventRow: 72×72 photo, title, one or two secondary lines. */
export function EventRowSkeleton({ lines = 2 }: { lines?: 1 | 2 }) {
  const { sizes, spacing, typography } = useTheme();
  const titleHeight = typography.itemTitle.lineHeight;
  const lineHeight = typography.secondary.lineHeight;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
      }}
    >
      <Skeleton width={sizes.thumbnail} height={sizes.thumbnail} radius="image" />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Skeleton width="80%" height={titleHeight} />
        <Skeleton width="55%" height={lineHeight} />
        {lines === 2 ? <Skeleton width="40%" height={lineHeight} /> : null}
      </View>
    </View>
  );
}
