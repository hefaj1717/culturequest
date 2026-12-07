import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { useTheme } from '@/theme';
import { Card, ProgressBar, Text } from '@/ui';

import { levelKey, levelProgress } from '../logic';
import type { MyProfile } from '../types';

/** One block: "1 240 XP", the level bar, what is left, and the tokens to spend. */
export function ProgressBlock({ profile }: { profile: MyProfile }) {
  const { t, i18n } = useTranslation();
  const { spacing } = useTheme();
  const { fraction, remaining } = levelProgress(profile);
  const language = i18n.language;

  return (
    <Card>
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <Text
            variant="number"
            accessibilityLabel={t('profile.xp', { xp: formatNumber(profile.total_xp, language) })}
          >
            {formatNumber(profile.total_xp, language)}
            <Text variant="heading">{` ${t('profile.xpUnit')}`}</Text>
          </Text>
          <Text variant="secondary" align="right" style={styles.tokens}>
            {t('profile.tokens', { count: profile.tokens })}
          </Text>
        </View>
        <ProgressBar
          value={fraction}
          accessibilityLabel={t('profile.levelProgress', { percent: Math.round(fraction * 100) })}
        />
        <Text variant="secondary">
          {remaining === null
            ? t('profile.maxLevel')
            : t('profile.toNextLevel', {
                xp: formatNumber(remaining, language),
                name: t(levelKey(profile.level + 1)),
              })}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  tokens: { flexShrink: 1 },
});
