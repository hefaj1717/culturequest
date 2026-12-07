import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { EmptyState, Screen, Text } from '@/ui';

interface TabPlaceholderProps {
  title: string;
  message: string;
  children?: ReactNode;
}

/** Temporary tab content until the real screens land in later stages. */
export function TabPlaceholder({ title, message, children }: TabPlaceholderProps) {
  const { spacing } = useTheme();

  return (
    <Screen scroll>
      <View style={{ paddingTop: spacing.xl }}>
        <Text variant="display">{title}</Text>
      </View>
      <EmptyState message={message} />
      {children}
    </Screen>
  );
}
