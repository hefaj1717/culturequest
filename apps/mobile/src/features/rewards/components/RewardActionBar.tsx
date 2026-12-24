import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import type { RewardState } from '../types';

interface RewardActionBarProps {
  state: RewardState;
  /** The sentence for states without a button (from `useRewardLabels().detailsState`). */
  sentence: string | null;
  online: boolean;
  /** The code is being prepared: the button shows it and ignores taps. */
  busy: boolean;
  /** Why the last "Odbierz" / "Pokaż kod" failed, if it did. */
  error: string | null;
  onRedeem: () => void;
  onShowCode: () => void;
}

/**
 * Stuck to the bottom. One filled button ("Odbierz" / "Pokaż kod") when the reward can be
 * claimed; otherwise one sentence that says why not. Offline, claiming needs the network.
 */
export function RewardActionBar({
  state,
  sentence,
  online,
  busy,
  error,
  onRedeem,
  onShowCode,
}: RewardActionBarProps) {
  const { t } = useTranslation();
  const { colors, spacing, sizes } = useTheme();
  const insets = useSafeAreaInsets();
  const actionable = state.kind === 'ready' || state.kind === 'activeCode';

  return (
    <View
      style={{
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.sm,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        gap: spacing.xs,
        borderTopWidth: sizes.hairline,
        borderTopColor: colors.border,
        backgroundColor: colors.background,
      }}
    >
      {error && actionable && online ? (
        <Text variant="secondary" color="danger" align="center" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {actionable && !online ? (
        <View style={{ minHeight: sizes.buttonHeight, justifyContent: 'center' }}>
          <Text
            variant="label"
            align="center"
            color="textSecondary"
            accessibilityLiveRegion="polite"
          >
            {t('rewards.details.offline')}
          </Text>
        </View>
      ) : state.kind === 'ready' ? (
        <>
          <Button
            fullWidth
            haptic
            variant="primary"
            label={t('rewards.details.redeem')}
            loading={busy}
            onPress={onRedeem}
          />
          <Text variant="secondary" align="center">
            {t('rewards.details.redeemHint')}
          </Text>
        </>
      ) : state.kind === 'activeCode' ? (
        <>
          {sentence ? (
            <Text variant="secondary" align="center">
              {sentence}
            </Text>
          ) : null}
          <Button
            fullWidth
            haptic
            variant="primary"
            label={t('rewards.details.showCode')}
            loading={busy}
            onPress={onShowCode}
          />
        </>
      ) : (
        <View style={{ minHeight: sizes.buttonHeight, justifyContent: 'center' }}>
          <Text variant="label" align="center" color="textSecondary">
            {sentence}
          </Text>
        </View>
      )}
    </View>
  );
}
