import { router } from 'expo-router';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme';
import { Button, IconButton, Screen, Text } from '@/ui';

import { useDeleteMyAccount } from './hooks';

const GONE = ['profile', 'points', 'passport', 'rewards', 'university', 'rsvps'] as const;

/**
 * Confirmation, no password (agreed): what disappears, that it cannot be undone, one red
 * button. On success the session ends on this phone and the app returns to the welcome screen.
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const online = useIsOnline();
  const remove = useDeleteMyAccount();

  const error = remove.error
    ? t(`settings.delete.error.${remove.error.reason}`)
    : !online
      ? t('settings.delete.error.offline')
      : null;

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton
          icon={XIcon}
          accessibilityLabel={t('common.close')}
          onPress={() => router.back()}
        />
      </View>
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display" accessibilityRole="header">
            {t('settings.delete.title')}
          </Text>
          <Text variant="body">{t('settings.delete.lead')}</Text>
        </View>
        <View style={{ gap: spacing.xs }}>
          <Text variant="itemTitle">{t('settings.delete.goneTitle')}</Text>
          {GONE.map((key) => (
            <Text key={key} variant="body" color="textSecondary">
              {`– ${t(`settings.delete.gone.${key}`)}`}
            </Text>
          ))}
        </View>
        <Text variant="secondary">{t('settings.delete.exportFirst')}</Text>
        {error ? (
          <Text variant="secondary" color="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <View style={{ gap: spacing.xs }}>
          <Button
            fullWidth
            variant="danger"
            label={t('settings.delete.confirm')}
            loading={remove.isPending}
            disabled={!online}
            onPress={() => remove.mutate()}
          />
          <Button
            fullWidth
            variant="text"
            label={t('settings.delete.cancel')}
            disabled={remove.isPending}
            onPress={() => router.back()}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ header: { flexDirection: 'row', justifyContent: 'flex-end' } });
