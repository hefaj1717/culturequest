import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

/** One quiet line instead of an error on every screen while the phone is offline. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const { colors, spacing, sizes } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        paddingHorizontal: spacing.screen,
        paddingVertical: spacing.xs,
        backgroundColor: colors.surfaceAlt,
        borderBottomWidth: sizes.hairline,
        borderBottomColor: colors.border,
      }}
    >
      <Text variant="secondary">{t('common.offline')}</Text>
    </View>
  );
}
