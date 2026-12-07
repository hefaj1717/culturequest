import { Pressable } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}

/** Filter pill. Selected uses `primary` – the accent colour is reserved for "happening now". */
export function Chip({ label, selected = false, onPress, disabled = false }: ChipProps) {
  const { colors, radius, spacing, sizes, motion } = useTheme();
  // Visual height is below the 44 pt touch minimum, so extend the hit area vertically.
  const slop = (sizes.hitTarget - sizes.chipHeight) / 2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop }}
      style={({ pressed }) => ({
        minHeight: sizes.chipHeight,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: sizes.hairline,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? motion.disabledOpacity : pressed ? motion.pressedOpacity : 1,
      })}
    >
      <Text variant="label" color={selected ? 'onPrimary' : 'text'} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
