import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Screen, Text } from '@/ui';

export interface CheckInStepProps {
  title: string;
  lead: string;
  /** Extra lines under the lead (e.g. the GPS accuracy note). */
  children?: ReactNode;
  /** The one filled button. */
  action?: { label: string; onPress: () => void; loading?: boolean };
  /** Text button under it, usually "Zamknij". */
  secondary?: { label: string; onPress: () => void };
}

/**
 * One full-screen step of the check-in modal: a permission to grant or an answer to read.
 * Text at the top, buttons at the bottom within thumb reach.
 */
export function CheckInStep({ title, lead, children, action, secondary }: CheckInStepProps) {
  const { spacing } = useTheme();
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.fill, { paddingTop: spacing.xxxl, gap: spacing.md }]}>
        <Text variant="display">{title}</Text>
        <Text variant="body" color="textSecondary">
          {lead}
        </Text>
        {children}
      </View>
      <View style={{ gap: spacing.sm, paddingBottom: spacing.md }}>
        {action ? (
          <Button
            fullWidth
            label={action.label}
            loading={action.loading}
            onPress={action.onPress}
          />
        ) : null}
        {secondary ? (
          <Button fullWidth variant="text" label={secondary.label} onPress={secondary.onPress} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
