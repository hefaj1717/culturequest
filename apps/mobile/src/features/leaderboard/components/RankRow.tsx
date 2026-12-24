import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { useTheme, type ColorToken } from '@/theme';
import { Text } from '@/ui';

import type { UniversityRank } from '../types';

const RANK_COLORS: Record<number, ColorToken> = { 1: 'gold', 2: 'silver', 3: 'bronze' };

interface RankRowProps {
  row: UniversityRank;
  onPress?: () => void;
  /** 1 px line under the row (full ranking); the home section has none. */
  divider?: boolean;
}

/**
 * Place, short name, average XP. Places 1–3 in gold, silver, bronze digits (no medals); the
 * user's university on `surfaceAlt` with "Twoja uczelnia" under the name.
 */
export function RankRow({ row, onPress, divider = false }: RankRowProps) {
  const { t, i18n } = useTranslation();
  const { colors, spacing, sizes, radius, typography, motion } = useTheme();
  const xp = formatNumber(row.avgXp, i18n.language);
  const tabular = { fontVariant: typography.number.fontVariant };
  const label = [
    t('home.rankingRow', { rank: row.rank, name: row.name, xp }),
    row.isMine ? t('home.rankingMine') : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint={onPress ? t('leaderboard.openUniversity') : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.line,
        {
          gap: spacing.sm,
          minHeight: sizes.hitTarget,
          paddingVertical: spacing.xs,
          paddingHorizontal: row.isMine ? spacing.xs : 0,
          borderRadius: row.isMine ? radius.field : 0,
          backgroundColor: row.isMine ? colors.surfaceAlt : 'transparent',
          borderBottomWidth: divider ? sizes.hairline : 0,
          borderBottomColor: colors.border,
          opacity: pressed ? motion.pressedOpacity : 1,
        },
      ]}
    >
      <Text
        variant="itemTitle"
        color={RANK_COLORS[row.rank] ?? 'text'}
        style={[tabular, { minWidth: spacing.lg }]}
      >
        {row.rank}
      </Text>
      <View style={styles.name}>
        <Text variant="body" numberOfLines={2}>
          {row.shortName}
        </Text>
        {row.isMine ? <Text variant="caption">{t('home.rankingMine')}</Text> : null}
      </View>
      <Text variant="body" style={tabular}>
        {t('profile.xp', { xp })}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
