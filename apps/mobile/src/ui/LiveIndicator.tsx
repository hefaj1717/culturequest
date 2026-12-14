import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Text } from './Text';

/** The accent dot alone, before a line that already says "Trwa do 15:15 · …". */
export function LiveDot() {
  const { colors, sizes, radius } = useTheme();
  return (
    <View
      style={{
        width: sizes.liveDot,
        height: sizes.liveDot,
        borderRadius: radius.pill,
        backgroundColor: colors.accent,
      }}
    />
  );
}

/** Accent dot and the word "Trwa". The only non-action use of the accent colour. */
export function LiveIndicator() {
  const { spacing } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.row, { gap: spacing.xs }]}>
      <LiveDot />
      <Text variant="secondary" color="accent">
        {t('common.live')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
