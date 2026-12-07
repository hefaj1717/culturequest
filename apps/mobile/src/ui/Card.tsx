import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface CardProps {
  children: ReactNode;
  /** When set, the whole card is one pressable target. Provide `accessibilityLabel` too. */
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Remove inner padding, e.g. for a full-bleed photo on top. */
  flush?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** One level only – never nest a Card inside a Card. No shadow; 1 px border. */
export function Card({ children, onPress, accessibilityLabel, flush = false, style }: CardProps) {
  const { colors, radius, spacing, sizes, motion } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: sizes.hairline,
    borderRadius: radius.card,
    padding: flush ? 0 : spacing.md,
    overflow: 'hidden',
  };

  if (!onPress) return <View style={[base, style]}>{children}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, { opacity: pressed ? motion.pressedOpacity : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}
