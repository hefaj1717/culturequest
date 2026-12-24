import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSignOut } from '@/features/auth/hooks';
import { PassportGrid } from '@/features/passport/components/PassportGrid';
import { VisitHistory } from '@/features/passport/components/VisitHistory';
import { RewardsSection } from '@/features/rewards/components/RewardsSection';
import { useRewards } from '@/features/rewards/hooks';
import { notBuiltYet } from '@/features/shell/notBuiltYet';
import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus';
import { useTheme } from '@/theme';
import { Button, ErrorState, Screen, Skeleton } from '@/ui';

import { ProfileHeader } from './components/ProfileHeader';
import { ProgressBlock } from './components/ProgressBlock';
import { useMyProfile } from './hooks';

function ProfileSkeleton() {
  const { t } = useTranslation();
  const { spacing, sizes, typography } = useTheme();
  return (
    <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      <Skeleton width={sizes.avatar} height={sizes.avatar} radius="pill" />
      <Skeleton width="60%" height={typography.display.lineHeight} />
      <Skeleton width="40%" height={typography.body.lineHeight} />
      <Skeleton height={sizes.thumbnail * 2} radius="card" />
    </View>
  );
}

export function ProfileScreen() {
  const { t } = useTranslation();
  const signOut = useSignOut();
  const { spacing } = useTheme();
  const profile = useMyProfile();
  const rewards = useRewards();
  useRefreshOnFocus([profile.refetch, rewards.refetch]);

  return (
    <Screen scroll contentContainerStyle={{ paddingTop: spacing.md }}>
      {profile.isPending ? (
        <ProfileSkeleton />
      ) : profile.isError ? (
        <ErrorState onRetry={() => void profile.refetch()} retrying={profile.isFetching} />
      ) : (
        <View style={{ gap: spacing.xxl }}>
          <View style={{ gap: spacing.xl }}>
            <ProfileHeader profile={profile.data} onSettings={notBuiltYet} />
            <ProgressBlock profile={profile.data} />
          </View>
          <PassportGrid />
          <RewardsSection
            tokens={profile.data.tokensAvailable}
            onOpen={(id) => router.push(`/reward/${id}`)}
          />
          <VisitHistory />
        </View>
      )}
      {/* Until settings exist (stage 7), sign-out lives at the bottom of the profile. */}
      <View style={{ paddingTop: spacing.xl }}>
        <Button
          variant="text"
          label={t('profile.signOut')}
          loading={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
        {__DEV__ ? (
          <>
            <Button
              variant="text"
              label={t('profile.devComponents')}
              onPress={() => router.push('/dev/ui')}
            />
            <Button
              variant="text"
              label={t('profile.devQr')}
              onPress={() => router.push('/dev/qr')}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}
