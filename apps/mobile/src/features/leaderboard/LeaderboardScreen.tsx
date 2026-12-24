import { router } from 'expo-router';
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, IconButton, Screen, SegmentedControl, Skeleton, Text } from '@/ui';

import { MyRankingNote } from './components/MyRankingNote';
import { RankRow } from './components/RankRow';
import { useRanking } from './hooks';
import type { RankingPeriod } from './types';

/** All ranked universities of the city, this month or this year. */
export function LeaderboardScreen() {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const [period, setPeriod] = useState<RankingPeriod>('month');
  const ranking = useRanking(period);
  useRefreshOnFocus([ranking.refetch]);

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', marginBottom: spacing.md }}>
        <IconButton
          icon={ArrowLeftIcon}
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
      </View>
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display" accessibilityRole="header">
            {t('leaderboard.title')}
          </Text>
          <Text variant="secondary">{t('leaderboard.caption')}</Text>
        </View>
        <SegmentedControl
          accessibilityLabel={t('leaderboard.periodLabel')}
          options={[
            { value: 'month', label: t('leaderboard.month') },
            { value: 'year', label: t('leaderboard.year') },
          ]}
          value={period}
          onChange={setPeriod}
        />
        {ranking.isPending ? (
          <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} height={sizes.hitTarget} />
            ))}
          </View>
        ) : ranking.isError ? (
          <ErrorState onRetry={() => void ranking.refetch()} retrying={ranking.isFetching} />
        ) : ranking.data.length === 0 ? (
          <View style={{ gap: spacing.md }}>
            <EmptyState
              message={
                period === 'month' ? t('leaderboard.emptyMonth') : t('leaderboard.emptyYear')
              }
            />
            <MyRankingNote rows={ranking.data} period={period} />
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <View>
              {ranking.data.map((row) => (
                <RankRow
                  key={row.universityId}
                  row={row}
                  divider
                  onPress={() => router.push(`/university/${row.universityId}`)}
                />
              ))}
            </View>
            <MyRankingNote rows={ranking.data} period={period} />
          </View>
        )}
      </View>
    </Screen>
  );
}
