import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Chip, Text } from '@/ui';

interface PreferenceRowProps<T extends string> {
  title: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * A heading and two or three choices (language, theme). Chips in a wrapping row, not a
 * segmented control: at 130% text on a small phone three labels do not fit in one line.
 */
export function PreferenceRow<T extends string>({
  title,
  options,
  value,
  onChange,
}: PreferenceRowProps<T>) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup" accessibilityLabel={title}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}
