import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMonthlyRanking } from '@/features/leaderboard/hooks';
import { selectPodiumWithMine } from '@/features/leaderboard/logic';
import { RankRow } from '@/features/leaderboard/components/RankRow';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, SectionHeader, Skeleton, Text } from '@/ui';

interface RankingSectionProps {
  onSeeAll: () => void;
  onOpen: (universityId: string) => void;
}

export function RankingSection({ onSeeAll, onOpen }: RankingSectionProps) {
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
            <RankRow key={row.universityId} row={row} onPress={() => onOpen(row.universityId)} />
          ))}
          {mine ? <RankRow row={mine} onPress={() => onOpen(mine.universityId)} /> : null}
        </View>
      )}
    </View>
  );
}
