import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useMyProfile } from '@/features/profile/hooks';
import { notBuiltYet } from '@/features/shell/notBuiltYet';
import { useIsOnline } from '@/lib/network';
import { useNow } from '@/lib/useNow';
import { useRefreshOnFocus } from '@/lib/useRefreshOnFocus';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, Screen, Skeleton, Text, useScreenBanner } from '@/ui';

import { RewardActionBar } from './components/RewardActionBar';
import { RewardFacts } from './components/RewardFacts';
import { RewardHero } from './components/RewardHero';
import { useReward } from './hooks';
import { rewardState } from './logic';
import { useRewardLabels } from './useRewardLabels';

interface RewardDetailsScreenProps {
  rewardId: string;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

function DetailsSkeleton() {
  const { t } = useTranslation();
  const { spacing, typography, sizes } = useTheme();
  const { width, height } = useWindowDimensions();
  return (
    <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      <Skeleton aspectRatio={width / Math.round(height * sizes.heroFraction)} radius="none" />
      <View style={{ paddingHorizontal: spacing.screen, gap: spacing.md }}>
        <Skeleton width="70%" height={typography.display.lineHeight} />
        <Skeleton width="50%" height={typography.itemTitle.lineHeight} />
        <Skeleton width="40%" height={typography.body.lineHeight} />
      </View>
    </View>
  );
}

/** Photo, title, partner, cost against the balance, conditions, and one action at the bottom. */
export function RewardDetailsScreen({ rewardId }: RewardDetailsScreenProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow();
  const online = useIsOnline();
  const banner = useScreenBanner();
  const labels = useRewardLabels();
  const reward = useReward(rewardId);
  const profile = useMyProfile();
  useRefreshOnFocus([reward.refetch, profile.refetch]);

  if (!reward.data || !profile.data) {
    const notFound = reward.data === null;
    const offlineWithoutData = !online && (reward.data === undefined || !profile.data);
    return (
      <Screen padded={false} edges={['top', 'bottom']}>
        {notFound ? (
          <EmptyState
            message={t('rewards.notFound')}
            action={{ label: t('common.back'), onPress: goBack }}
          />
        ) : offlineWithoutData ? (
          <EmptyState
            message={t('rewards.offlineEmpty')}
            action={{ label: t('common.back'), onPress: goBack }}
          />
        ) : reward.isError || profile.isError ? (
          <View style={{ paddingHorizontal: spacing.screen }}>
            <ErrorState
              onRetry={() => {
                void reward.refetch();
                void profile.refetch();
              }}
              retrying={reward.isFetching || profile.isFetching}
            />
          </View>
        ) : (
          <DetailsSkeleton />
        )}
      </Screen>
    );
  }

  const data = reward.data;
  const tokens = profile.data.tokensAvailable;
  const state = rewardState(data, tokens);

  return (
    <Screen padded={false} edges={[]}>
      <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <RewardHero reward={data} onBack={goBack} />
        {banner}
        <View
          style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.lg, gap: spacing.lg }}
        >
          <Text variant="display">{data.title}</Text>
          <RewardFacts reward={data} tokensAvailable={tokens} />
          {data.description ? <Text variant="body">{data.description}</Text> : null}
        </View>
      </ScrollView>
      <RewardActionBar
        state={state}
        sentence={labels.detailsState(data, state, now)}
        online={online}
        // The code screen arrives in stage 7 task 3. Until then both buttons only say so and
        // never call redeem_reward_start.
        onRedeem={notBuiltYet}
        onShowCode={notBuiltYet}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
