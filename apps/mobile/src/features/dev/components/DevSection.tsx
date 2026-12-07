import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

/** Sections are separated by spacing and a 1 px line – never nested cards. */
export function DevSection({ title, children }: { title: string; children: ReactNode }) {
  const { spacing, colors, sizes } = useTheme();
  return (
    <View
      style={{
        paddingVertical: spacing.xl,
        gap: spacing.sm,
        borderBottomWidth: sizes.hairline,
        borderBottomColor: colors.border,
      }}
    >
      <Text variant="heading">{title}</Text>
      {children}
    </View>
  );
}
