import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { useTheme, type ColorToken } from '@/theme';
import { ErrorState, Skeleton, Text } from '@/ui';

import type { UniversityRank } from '../types';

const RANK_COLORS: Record<number, ColorToken> = { 1: 'gold', 2: 'silver', 3: 'bronze' };

interface StandingProps {
  heading: string;
  /** Said when the university is not ranked: never how many active students it has. */
  notRanked: string;
  standing: UniversityRank | null;
  pending: boolean;
  error: boolean;
  onRetry: () => void;
  retrying: boolean;
}

/** One period on the university profile: place, average XP and active students, or why not. */
export function Standing({
  heading,
  notRanked,
  standing,
  pending,
  error,
  onRetry,
  retrying,
}: StandingProps) {
  const { t, i18n } = useTranslation();
  const { spacing, typography } = useTheme();
  const tabular = { fontVariant: typography.number.fontVariant };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="heading" accessibilityRole="header">
        {heading}
      </Text>
      {pending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.xs }}>
          <Skeleton width="40%" height={typography.itemTitle.lineHeight} />
          <Skeleton width="80%" height={typography.body.lineHeight} />
        </View>
      ) : error ? (
        <ErrorState onRetry={onRetry} retrying={retrying} />
      ) : standing ? (
        <>
          <Text variant="itemTitle" color={RANK_COLORS[standing.rank] ?? 'text'} style={tabular}>
            {t('leaderboard.university.rank', { rank: standing.rank })}
          </Text>
          <Text variant="body" style={tabular}>
            {t('leaderboard.university.avgXp', {
              xp: formatNumber(standing.avgXp, i18n.language),
            })}
          </Text>
          <Text variant="secondary" style={tabular}>
            {t('leaderboard.university.active', { count: standing.activeStudents })}
          </Text>
        </>
      ) : (
        <Text variant="body" color="textSecondary">
          {notRanked}
        </Text>
      )}
    </View>
  );
}
