import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  /** One short, human sentence: "Na dziś nie ma więcej wydarzeń. Zajrzyj jutro rano." */
  message: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ message, action }: EmptyStateProps) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.container, { paddingVertical: spacing.xxxl, gap: spacing.md }]}>
      <Text variant="body" color="textSecondary" align="center">
        {message}
      </Text>
      {action ? <Button variant="outline" label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});
