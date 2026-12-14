import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Already translated. */
  error?: string;
}

export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  const { colors, sizes, spacing, radius } = useTheme();
  const borderColor = error ? colors.danger : checked ? colors.primary : colors.textSecondary;

  return (
    <View style={{ gap: spacing.xxs }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        accessibilityHint={error}
        onPress={() => onChange(!checked)}
        style={[styles.row, { minHeight: sizes.hitTarget, gap: spacing.sm }]}
      >
        <View
          style={[
            styles.box,
            {
              width: sizes.checkbox,
              height: sizes.checkbox,
              borderRadius: radius.button / 2,
              borderWidth: sizes.checkboxBorder,
              borderColor,
              backgroundColor: checked ? colors.primary : colors.surface,
            },
          ]}
        >
          {checked ? (
            <CheckIcon size={sizes.checkboxIcon} color={colors.onPrimary} weight="regular" />
          ) : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {error ? (
        <Text variant="secondary" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  box: { alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
});
