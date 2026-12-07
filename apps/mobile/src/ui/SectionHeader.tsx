import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

export interface SectionHeaderProps {
  /** Plain sentence case: "Dziś i jutro". Never uppercase with letter spacing. */
  title: string;
  /** Optional text link on the right, e.g. "Wszystkie". */
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
}

export function SectionHeader({ title, action }: SectionHeaderProps) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <Text variant="heading" style={styles.title}>
        {title}
      </Text>
      {action ? (
        <Button
          variant="text"
          label={action.label}
          onPress={action.onPress}
          accessibilityLabel={action.accessibilityLabel ?? action.label}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexShrink: 1 },
});
