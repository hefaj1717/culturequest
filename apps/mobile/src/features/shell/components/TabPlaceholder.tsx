import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { EmptyState, Screen, Text } from '@/ui';

interface TabPlaceholderProps {
  title: string;
  /** Short status under the title, e.g. "Wkrótce". Plain text, no icon. */
  status?: string;
  message: string;
  children?: ReactNode;
}

/** Temporary tab content until the real screens land in later stages. */
export function TabPlaceholder({ title, status, message, children }: TabPlaceholderProps) {
  const { spacing } = useTheme();

  return (
    <Screen scroll>
      <View style={{ paddingTop: spacing.xl, gap: spacing.xs }}>
        <Text variant="display">{title}</Text>
        {status ? (
          <Text variant="label" color="textSecondary">
            {status}
          </Text>
        ) : null}
      </View>
      <EmptyState message={message} />
      {children}
    </Screen>
  );
}
