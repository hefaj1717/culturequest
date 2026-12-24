import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Screen, Text } from '@/ui';

import type { GateView } from '../gate';

interface GateScreenProps {
  view: Exclude<GateView, 'stack'>;
  onRetry: () => void;
  retrying: boolean;
  onSignOut: () => void;
  signingOut: boolean;
}

/**
 * Shown instead of a blank screen while we do not know where the user belongs, and when that
 * check fails: always a way forward ("Spróbuj ponownie") and a way out ("Wyloguj").
 */
export function GateScreen({ view, onRetry, retrying, onSignOut, signingOut }: GateScreenProps) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();

  if (view === 'waiting') {
    return (
      <Screen>
        <View
          style={styles.center}
          accessible
          accessibilityLabel={t('common.loading')}
          accessibilityRole="progressbar"
        >
          <ActivityIndicator color={colors.textSecondary} />
        </View>
      </Screen>
    );
  }

  const message =
    view === 'offline' ? t('gate.offline') : view === 'slow' ? t('gate.slow') : t('gate.error');

  return (
    <Screen>
      <View style={[styles.center, { gap: spacing.md }]} accessibilityLiveRegion="polite">
        <Text variant="title" align="center">
          {view === 'error' ? t('common.errorTitle') : t('gate.title')}
        </Text>
        <Text variant="body" color="textSecondary" align="center">
          {message}
        </Text>
        <View style={{ gap: spacing.xs, alignSelf: 'stretch', marginTop: spacing.md }}>
          <Button
            fullWidth
            variant="outline"
            label={t('common.retry')}
            loading={retrying}
            onPress={onRetry}
          />
          <Button
            fullWidth
            variant="text"
            label={t('profile.signOut')}
            loading={signingOut}
            onPress={onSignOut}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
