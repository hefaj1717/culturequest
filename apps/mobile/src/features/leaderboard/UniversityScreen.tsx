import { router } from 'expo-router';
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, IconButton, Screen, Skeleton, Text } from '@/ui';

import { Standing } from './components/Standing';
import { useRanking, useUniversity } from './hooks';
import { standingOf } from './logic';

/**
 * Name, then this month and this year. Student numbers come only from the ranking, which leaves
 * out universities with fewer than 5 active students, so a small group is never counted here.
 * No podium history: the database has no ranking seasons (PLAN.md, stage 7).
 */
export function UniversityScreen({ universityId }: { universityId: string }) {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();
  const university = useUniversity(universityId);
  const month = useRanking('month');
  const year = useRanking('year');
  useRefreshOnFocus([university.refetch, month.refetch, year.refetch]);
  const thisMonth = standingOf(month.data, universityId);
  const thisYear = standingOf(year.data, universityId);
  const mine = thisMonth?.isMine === true || thisYear?.isMine === true;

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', marginBottom: spacing.md }}>
        <IconButton
          icon={ArrowLeftIcon}
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
      </View>
      {university.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
          <Skeleton width="80%" height={typography.display.lineHeight} />
          <Skeleton width="30%" height={typography.body.lineHeight} />
        </View>
      ) : university.isError ? (
        <ErrorState onRetry={() => void university.refetch()} retrying={university.isFetching} />
      ) : university.data === null ? (
        <EmptyState message={t('leaderboard.university.notFound')} />
      ) : (
        <View style={{ gap: spacing.xl }}>
          <View style={{ gap: spacing.xs }}>
            <Text variant="display" accessibilityRole="header">
              {university.data.name}
            </Text>
            <Text variant="secondary">
              {mine
                ? `${university.data.shortName} · ${t('leaderboard.university.mine')}`
                : university.data.shortName}
            </Text>
          </View>
          <Standing
            heading={t('leaderboard.month')}
            notRanked={t('leaderboard.university.notRankedMonth')}
            standing={thisMonth}
            pending={month.isPending}
            error={month.isError}
            onRetry={() => void month.refetch()}
            retrying={month.isFetching}
          />
          <Standing
            heading={t('leaderboard.year')}
            notRanked={t('leaderboard.university.notRankedYear')}
            standing={thisYear}
            pending={year.isPending}
            error={year.isError}
            onRetry={() => void year.refetch()}
            retrying={year.isFetching}
          />
        </View>
      )}
    </Screen>
  );
}
