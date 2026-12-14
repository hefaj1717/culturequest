import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { useTheme } from '@/theme';
import { Card, ProgressBar, Text } from '@/ui';

import { levelKey, levelProgress } from '../logic';
import type { MyProfile } from '../types';

/** One block: "1 240 XP", the level bar, then what is left and the tokens to spend on one line. */
export function ProgressBlock({ profile }: { profile: MyProfile }) {
  const { t, i18n } = useTranslation();
  const { spacing } = useTheme();
  const { fraction, remaining } = levelProgress(profile);
  const language = i18n.language;

  return (
    <Card>
      <View style={{ gap: spacing.sm }}>
        <Text
          variant="number"
          accessibilityLabel={t('profile.xp', { xp: formatNumber(profile.totalXp, language) })}
        >
          {formatNumber(profile.totalXp, language)}
          <Text variant="heading">{` ${t('profile.xpUnit')}`}</Text>
        </Text>
        <ProgressBar
          value={fraction}
          accessibilityLabel={t('profile.levelProgress', { percent: Math.round(fraction * 100) })}
        />
        {/* "260 XP do poziomu Influencer" on the left, "35 żetonów do wydania" on the right. */}
        <View style={[styles.row, { columnGap: spacing.md }]}>
          <Text variant="secondary" style={styles.cell}>
            {remaining === null
              ? t('profile.maxLevel')
              : t('profile.toNextLevel', {
                  xp: formatNumber(remaining, language),
                  name: t(levelKey(profile.level + 1)),
                })}
          </Text>
          <Text variant="secondary" align="right" style={styles.cell}>
            {t('profile.tokens', { count: profile.tokensAvailable })}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cell: { flexShrink: 1 },
});
