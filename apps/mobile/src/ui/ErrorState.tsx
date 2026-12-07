import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

export interface ErrorStateProps {
  onRetry: () => void;
  /** Overrides the generic copy when we know what went wrong. */
  title?: string;
  message?: string;
  retrying?: boolean;
}

export function ErrorState({ onRetry, title, message, retrying = false }: ErrorStateProps) {
  const { spacing } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.container, { paddingVertical: spacing.xxxl, gap: spacing.xs }]}
    >
      <Text variant="heading" align="center">
        {title ?? t('common.errorTitle')}
      </Text>
      <Text variant="body" color="textSecondary" align="center">
        {message ?? t('common.errorBody')}
      </Text>
      <View style={{ marginTop: spacing.md }}>
        <Button variant="outline" label={t('common.retry')} onPress={onRetry} loading={retrying} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});
