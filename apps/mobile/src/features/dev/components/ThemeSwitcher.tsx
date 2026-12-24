import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { setThemePreference } from '@/lib/preferences';
import { useTheme, useThemePreference, type ThemePreference } from '@/theme';
import { Chip, Text } from '@/ui';

const OPTIONS: {
  value: ThemePreference;
  labelKey: 'dev.themeSystem' | 'dev.themeLight' | 'dev.themeDark';
}[] = [
  { value: 'system', labelKey: 'dev.themeSystem' },
  { value: 'light', labelKey: 'dev.themeLight' },
  { value: 'dark', labelKey: 'dev.themeDark' },
];

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const preference = useThemePreference((state) => state.preference);

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="secondary">{t('dev.themeLabel')}</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: spacing.xs }}>
        {OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={t(option.labelKey)}
            selected={preference === option.value}
            onPress={() => void setThemePreference(option.value)}
          />
        ))}
      </View>
    </View>
  );
}
