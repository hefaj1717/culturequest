import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMyProfile } from '@/features/profile/hooks';
import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { myRankingNote } from '../logic';
import type { RankingPeriod, UniversityRank } from '../types';

/**
 * Under the ranking: why the user's university is missing, and what to do. "Below the
 * threshold" never says how many active students there are.
 */
export function MyRankingNote({ rows, period }: { rows: UniversityRank[]; period: RankingPeriod }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const profile = useMyProfile();
  if (!profile.data) return null;
  const university = profile.data.university;
  const note = myRankingNote(
    { universityId: university?.id ?? null, status: profile.data.membershipStatus },
    rows,
  );
  if (note === null) return null;

  const sentence =
    note === 'noUniversity'
      ? t('leaderboard.note.noUniversity')
      : note === 'pending'
        ? t('leaderboard.note.pending')
        : t(
            period === 'month'
              ? 'leaderboard.note.notRankedMonth'
              : 'leaderboard.note.notRankedYear',
            {
              name: university?.name ?? '',
            },
          );

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="secondary">{sentence}</Text>
      {note === 'notRanked' ? null : (
        <Button
          variant="text"
          label={
            note === 'pending'
              ? t('leaderboard.note.confirmEmail')
              : t('leaderboard.note.pickUniversity')
          }
          onPress={() =>
            router.push(note === 'pending' ? '/settings/student-email' : '/settings/university')
          }
        />
      )}
    </View>
  );
}
