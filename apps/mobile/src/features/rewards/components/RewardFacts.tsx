import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { Reward } from '../types';
import { useRewardLabels } from '../useRewardLabels';

interface RewardFactsProps {
  reward: Reward;
  tokensAvailable: number;
}

/** Partner, address, cost against the balance, hours, dates and how often. Lines only when set. */
export function RewardFacts({ reward, tokensAvailable }: RewardFactsProps) {
  const { t, i18n } = useTranslation();
  const { spacing, typography } = useTheme();
  const labels = useRewardLabels();
  const tabular = { fontVariant: typography.number.fontVariant };
  const hours = labels.schedule(reward.availability);
  const { from, until } = reward.availability;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xxs }}>
        <Text variant="itemTitle">{reward.partner.name}</Text>
        {reward.partner.address ? <Text variant="secondary">{reward.partner.address}</Text> : null}
      </View>
      <Text variant="body" style={tabular}>
        {t('rewards.details.costLine', {
          cost: labels.cost(reward.tokenCost),
          balance: formatNumber(tokensAvailable, i18n.language),
        })}
      </Text>
      <View style={{ gap: spacing.xxs }}>
        {hours ? (
          <Text variant="secondary">{t('rewards.details.hours', { schedule: hours })}</Text>
        ) : null}
        {from ? (
          <Text variant="secondary">
            {t('rewards.details.from', { date: labels.calendarDate(from) })}
          </Text>
        ) : null}
        {until ? (
          <Text variant="secondary">
            {t('rewards.details.until', { date: labels.calendarDate(until) })}
          </Text>
        ) : null}
        {reward.cooldownDays > 0 ? (
          <Text variant="secondary">
            {t('rewards.details.cooldownRule', { count: reward.cooldownDays })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
