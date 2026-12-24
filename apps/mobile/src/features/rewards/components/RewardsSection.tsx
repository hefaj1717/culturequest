import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRowSkeleton } from '@/features/events/components/EventRowSkeleton';
import { useIsOnline } from '@/lib/network';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, ListItem, SectionHeader } from '@/ui';

import { useRefreshAtCodeExpiry, useRewards } from '../hooks';
import { sortRewards } from '../logic';
import { useRewardLabels } from '../useRewardLabels';

interface RewardsSectionProps {
  /** Tokens not held by a code (`tokensAvailable` from the profile). */
  tokens: number;
  onOpen: (rewardId: string) => void;
}

/** An active code and what can be claimed now on top; the rest say what stands in the way. */
export function RewardsSection({ tokens, onOpen }: RewardsSectionProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  // Every few seconds, so "Masz aktywny kod" goes away right when the code runs out.
  const now = useNow(5000);
  const online = useIsOnline();
  const labels = useRewardLabels();
  const rewards = useRewards();
  useRefreshAtCodeExpiry(rewards.data);
  const items = sortRewards(rewards.data ?? [], tokens, now);

  return (
    <View style={{ gap: spacing.xxs }}>
      <SectionHeader title={t('profile.rewards')} />
      {rewards.data === undefined && !online ? (
        <EmptyState message={t('rewards.offlineEmpty')} />
      ) : rewards.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')}>
          <EventRowSkeleton />
          <EventRowSkeleton />
        </View>
      ) : rewards.isError ? (
        <ErrorState onRetry={() => void rewards.refetch()} retrying={rewards.isFetching} />
      ) : items.length === 0 ? (
        <EmptyState message={t('rewards.empty')} />
      ) : (
        items.map(({ reward, state }, index) => (
          <ListItem
            key={reward.id}
            title={reward.title}
            subtitle={t('rewards.listLine', {
              partner: reward.partner.name,
              cost: labels.cost(reward.tokenCost),
            })}
            meta={labels.listState(reward, state, now)}
            onPress={() => onOpen(reward.id)}
            divider={index < items.length - 1}
          />
        ))
      )}
    </View>
  );
}
