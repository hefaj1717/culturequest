import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Screen, Text } from '@/ui';

export interface AuthLayoutProps {
  title: string;
  lead?: string;
  children: ReactNode;
}

/** Title in Newsreader, one short sentence, then the form. Shared by sign-in and onboarding. */
export function AuthLayout({ title, lead, children }: AuthLayoutProps) {
  const { spacing } = useTheme();
  return (
    <Screen scroll edges={['top', 'bottom']} contentContainerStyle={{ paddingTop: spacing.xxl }}>
      <View style={{ gap: spacing.xs, marginBottom: spacing.xl }}>
        <Text variant="display">{title}</Text>
        {lead ? <Text color="textSecondary">{lead}</Text> : null}
      </View>
      <View style={{ gap: spacing.md }}>{children}</View>
    </Screen>
  );
}
