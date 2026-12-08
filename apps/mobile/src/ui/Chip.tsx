import { Pressable } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}

/**
 * Filter pill, never filled. Selected: 1.5 px `primary` outline and `primary` text; unselected:
 * hairline `border` and `textSecondary`. The accent colour is reserved for "happening now".
 */
export function Chip({ label, selected = false, onPress, disabled = false }: ChipProps) {
  const { colors, radius, spacing, sizes, motion } = useTheme();
  // Visual height is below the 44 pt touch minimum, so extend the hit area vertically.
  const slop = (sizes.hitTarget - sizes.chipHeight) / 2;
  const borderWidth = selected ? sizes.chipSelectedBorder : sizes.hairline;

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
        // The thicker outline eats into the padding, so the label does not shift on toggle.
        paddingHorizontal: spacing.md - (borderWidth - sizes.hairline),
        borderRadius: radius.pill,
        borderWidth,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? motion.disabledOpacity : pressed ? motion.pressedOpacity : 1,
      })}
    >
      <Text variant="label" color={selected ? 'primary' : 'textSecondary'} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
