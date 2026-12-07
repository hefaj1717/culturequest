import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useMonthlyRanking } from '@/features/leaderboard/hooks';
import { selectPodiumWithMine } from '@/features/leaderboard/logic';
import type { UniversityRankingRow } from '@/features/leaderboard/types';
import { formatNumber } from '@/lib/format';
import { useTheme, type ColorToken } from '@/theme';
import { EmptyState, ErrorState, SectionHeader, Skeleton, Text } from '@/ui';

const RANK_COLORS: Record<number, ColorToken> = { 1: 'gold', 2: 'silver', 3: 'bronze' };

function RankLine({ row }: { row: UniversityRankingRow }) {
  const { t, i18n } = useTranslation();
  const { spacing, typography } = useTheme();
  const xp = formatNumber(row.avg_xp, i18n.language);
  const tabular = { fontVariant: typography.number.fontVariant };

  return (
    <View
      accessible
      accessibilityLabel={[
        t('home.rankingRow', { rank: row.rank, name: row.name, xp }),
        row.is_mine ? t('home.rankingMine') : null,
      ]
        .filter(Boolean)
        .join(', ')}
      style={[styles.line, { gap: spacing.sm, paddingVertical: spacing.xs }]}
    >
      <Text
        variant="itemTitle"
        color={RANK_COLORS[row.rank] ?? 'text'}
        style={[tabular, { minWidth: spacing.lg }]}
      >
        {row.rank}
      </Text>
      <View style={styles.name}>
        <Text variant="body" numberOfLines={1}>
          {row.short_name}
        </Text>
        {row.is_mine ? <Text variant="caption">{t('home.rankingMine')}</Text> : null}
      </View>
      <Text variant="body" style={tabular}>
        {t('profile.xp', { xp })}
      </Text>
    </View>
  );
}

export function RankingSection({ onSeeAll }: { onSeeAll: () => void }) {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();
  const ranking = useMonthlyRanking();
  const { podium, mine } = selectPodiumWithMine(ranking.data ?? []);

  return (
    <View style={{ gap: spacing.xs }}>
      <SectionHeader
        title={t('home.ranking')}
        action={{
          label: t('home.rankingAll'),
          accessibilityLabel: t('home.rankingFull'),
          onPress: onSeeAll,
        }}
      />
      <Text variant="secondary">{t('home.rankingCaption')}</Text>
      {ranking.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.sm }}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} height={typography.body.lineHeight} />
          ))}
        </View>
      ) : ranking.isError ? (
        <ErrorState onRetry={() => void ranking.refetch()} retrying={ranking.isFetching} />
      ) : podium.length === 0 ? (
        <EmptyState message={t('home.rankingEmpty')} />
      ) : (
        <View>
          {podium.map((row) => (
            <RankLine key={row.university_id} row={row} />
          ))}
          {mine ? <RankLine row={mine} /> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
