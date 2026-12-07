import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

/**
 * Two or three mutually exclusive views (Lista / Mapa). Outlined, the selected segment on
 * `surfaceAlt` – never filled with primary, so it does not compete with the screen's main button.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { colors, sizes, spacing, radius, motion } = useTheme();
  const slop = (sizes.hitTarget - sizes.chipHeight) / 2;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.row,
        {
          borderRadius: radius.pill,
          borderWidth: sizes.hairline,
          borderColor: colors.border,
          padding: spacing.xxs,
        },
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            hitSlop={{ top: slop, bottom: slop }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => ({
              minHeight: sizes.chipHeight - 2 * spacing.xxs,
              paddingHorizontal: spacing.sm,
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: selected ? colors.surfaceAlt : 'transparent',
              opacity: pressed ? motion.pressedOpacity : 1,
            })}
          >
            <Text variant="label" color={selected ? 'text' : 'textSecondary'} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'flex-start' },
});
