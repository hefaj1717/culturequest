import type { Language } from '@culturequest/i18n';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSignOut } from '@/features/auth/hooks';
import { setThemePreference, usePreferences } from '@/lib/preferences';
import { useTheme, type ThemePreference } from '@/theme';
import { Button, Screen, Text } from '@/ui';

import { PreferenceRow } from './components/PreferenceRow';
import { UniversitySettings } from './components/UniversitySettings';
import { useChangeLanguage, useExportMyData } from './hooks';

type LanguageChoice = 'device' | Language;

/** Language and theme (this phone), university, account. Dev tools only in development. */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const theme = usePreferences((state) => state.theme);
  const language = usePreferences((state) => state.language);
  const changeLanguage = useChangeLanguage();
  const signOut = useSignOut();
  const exportData = useExportMyData();

  return (
    <Screen scroll>
      <View style={{ gap: spacing.xl, paddingBottom: spacing.xl }}>
        <Text variant="display" accessibilityRole="header">
          {t('settings.title')}
        </Text>
        <PreferenceRow<LanguageChoice>
          title={t('settings.language')}
          options={[
            { value: 'device', label: t('settings.asPhone') },
            { value: 'pl', label: t('settings.polish') },
            { value: 'en', label: t('settings.english') },
          ]}
          value={language ?? 'device'}
          onChange={(choice) => changeLanguage(choice === 'device' ? null : choice)}
        />
        <PreferenceRow<ThemePreference>
          title={t('settings.theme')}
          options={[
            { value: 'system', label: t('settings.asPhone') },
            { value: 'light', label: t('settings.light') },
            { value: 'dark', label: t('settings.dark') },
          ]}
          value={theme}
          onChange={(choice) => void setThemePreference(choice)}
        />
        <Text variant="secondary">{t('settings.phoneOnly')}</Text>
        <UniversitySettings />
        <View style={{ gap: spacing.xs }}>
          <Text variant="heading" accessibilityRole="header">
            {t('settings.account')}
          </Text>
          <Button
            variant="outline"
            label={t('profile.signOut')}
            loading={signOut.isPending}
            onPress={() => signOut.mutate()}
          />
          <Button
            variant="text"
            label={t('settings.export.action')}
            loading={exportData.isPending}
            onPress={() => exportData.mutate()}
          />
          {exportData.error ? (
            <Text variant="secondary" color="danger" accessibilityLiveRegion="polite">
              {exportData.error.reason === 'offline'
                ? t('settings.export.offline')
                : t('settings.export.failed')}
            </Text>
          ) : null}
          <Text variant="secondary">{t('settings.export.lead')}</Text>
          <Button
            variant="dangerText"
            label={t('settings.delete.action')}
            onPress={() => router.push('/settings/delete-account')}
          />
        </View>
        {__DEV__ ? (
          <View style={{ gap: spacing.xs }}>
            <Text variant="heading" accessibilityRole="header">
              {t('settings.developer')}
            </Text>
            <Button
              variant="text"
              label={t('profile.devComponents')}
              onPress={() => router.push('/dev/ui')}
            />
            <Button
              variant="text"
              label={t('profile.devQr')}
              onPress={() => router.push('/dev/qr')}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
