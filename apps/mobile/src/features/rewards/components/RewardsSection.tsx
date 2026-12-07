import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRowSkeleton } from '@/features/events/components/EventRowSkeleton';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, ListItem, SectionHeader } from '@/ui';

import { useRewards } from '../hooks';
import { sortRewardsByAvailability } from '../logic';

interface RewardsSectionProps {
  tokens: number;
  onOpen: (rewardId: string) => void;
}

/** Claimable first; the rest say how many tokens are missing instead of showing a padlock. */
export function RewardsSection({ tokens, onOpen }: RewardsSectionProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const rewards = useRewards();
  const items = sortRewardsByAvailability(rewards.data ?? [], tokens);

  return (
    <View style={{ gap: spacing.xxs }}>
      <SectionHeader title={t('profile.rewards')} />
      {rewards.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')}>
          <EventRowSkeleton />
          <EventRowSkeleton />
        </View>
      ) : rewards.isError ? (
        <ErrorState onRetry={() => void rewards.refetch()} retrying={rewards.isFetching} />
      ) : items.length === 0 ? (
        <EmptyState message={t('profile.rewardsEmpty')} />
      ) : (
        items.map(({ reward, missing }, index) => (
          <ListItem
            key={reward.id}
            title={reward.title}
            subtitle={t('profile.rewardLine', {
              partner: reward.partner.name,
              cost: t('profile.rewardCost', { count: reward.token_cost }),
            })}
            meta={
              missing === 0
                ? t('profile.rewardReady')
                : t('profile.rewardMissing', { count: missing })
            }
            onPress={() => onOpen(reward.id)}
            divider={index < items.length - 1}
          />
        ))
      )}
    </View>
  );
}
