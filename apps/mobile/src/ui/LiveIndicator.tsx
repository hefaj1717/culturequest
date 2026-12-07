import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Text } from './Text';

/** Accent dot and the word "Trwa". The only non-action use of the accent colour. */
export function LiveIndicator() {
  const { colors, sizes, spacing, radius } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.row, { gap: spacing.xs }]}>
      <View
        style={{
          width: sizes.liveDot,
          height: sizes.liveDot,
          borderRadius: radius.pill,
          backgroundColor: colors.accent,
        }}
      />
      <Text variant="secondary" color="accent">
        {t('common.live')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
