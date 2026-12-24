import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';

import { useIsOnline } from '@/lib/network';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { Button, IconButton, Screen, Skeleton, Text } from '@/ui';

import { RedeemCode } from './components/RedeemCode';
import { RedeemOutcome } from './components/RedeemOutcome';
import {
  type ActiveCode,
  useActiveCode,
  useCancelRedemption,
  useForgetCodeOnClose,
  useRedemptionStatus,
  useRefreshRewardsAndTokens,
  useStartRedemption,
} from './hooks';
import { isFinal, redeemErrorKey, redeemView, secondsLeft, serverOffsetMs } from './redeemLogic';
import { useRewardLabels } from './useRewardLabels';

/** Polling has failed for this long (about three polls): say the connection is the problem. */
const POLL_TROUBLE_MS = 9000;
const RETRYABLE = new Set(['tryAgain', 'offline', 'rateLimited', 'generic']);

function close(rewardId: string) {
  if (router.canGoBack()) router.back();
  else router.replace(`/reward/${rewardId}`);
}

interface RunningCodeProps {
  active: ActiveCode;
  onRegenerate: () => void;
  regenerating: boolean;
}

/** One code from start to its end: countdown on the server clock, polling, cancel. */
function RunningCode({ active, onRegenerate, regenerating }: RunningCodeProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow(1000);
  const online = useIsOnline();
  const refresh = useRefreshRewardsAndTokens();
  const { code } = active;
  const status = useRedemptionStatus(code.redemptionId);
  const cancel = useCancelRedemption();
  const [claimedByCancel, setClaimedByCancel] = useState(false);

  const offset = status.data
    ? serverOffsetMs(status.data.serverNow, status.dataUpdatedAt)
    : serverOffsetMs(code.serverNow, active.receivedAtMs);
  const seconds = secondsLeft(status.data?.expiresAt ?? code.expiresAt, offset, now.getTime());
  const view = claimedByCancel
    ? 'confirmed'
    : redeemView(status.data?.status ?? 'pending', seconds);

  // At zero on our side: ask the server once more before saying "Kod wygasł".
  const checkedAtZero = useRef(false);
  useEffect(() => {
    if (view !== 'checking' || checkedAtZero.current) return;
    checkedAtZero.current = true;
    void status.refetch();
  }, [view, status]);

  const finalView = isFinal(view) ? view : null;
  const onFinal = useRef<(final: string) => void>(() => undefined);
  useEffect(() => {
    onFinal.current = (final) => {
      void refresh();
      if (final === 'confirmed') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        AccessibilityInfo.announceForAccessibility(t('rewards.redeem.confirmed'));
      }
    };
  });
  // Once per final state: refresh rewards and tokens, and celebrate a confirmation.
  useEffect(() => {
    if (finalView !== null) onFinal.current(finalView);
  }, [finalView]);

  if (view === 'confirmed') {
    return (
      <RedeemOutcome
        kind="confirmed"
        title={code.rewardTitle || status.data?.rewardTitle || ''}
        tokenCost={code.tokenCost}
        onDone={() => close(code.rewardId)}
      />
    );
  }
  if (view === 'expired' || view === 'cancelled') {
    return (
      <RedeemOutcome
        kind="expired"
        onRegenerate={onRegenerate}
        regenerating={regenerating}
        onClose={() => close(code.rewardId)}
      />
    );
  }

  const lastAnswer = status.dataUpdatedAt || active.receivedAtMs;
  const pollTrouble = !online || (status.isError && now.getTime() - lastAnswer > POLL_TROUBLE_MS);

  return (
    <View style={{ gap: spacing.lg }}>
      <RedeemCode code={code.code} secondsLeft={seconds} />
      {view === 'checking' ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="body" align="center" accessibilityLiveRegion="polite">
            {status.isError ? t('rewards.redeem.checkFailed') : t('rewards.redeem.checking')}
          </Text>
          {status.isError ? (
            <Button
              variant="outline"
              label={t('common.retry')}
              loading={status.isFetching}
              onPress={() => void status.refetch()}
            />
          ) : null}
        </View>
      ) : (
        <Text variant="secondary" align="center">
          {t('rewards.redeem.showAtCounter')}
        </Text>
      )}
      {pollTrouble ? (
        <Text variant="secondary" align="center" accessibilityLiveRegion="polite">
          {t('rewards.redeem.pollTrouble')}
        </Text>
      ) : null}
      {cancel.isError ? (
        <Text variant="secondary" color="danger" align="center" accessibilityLiveRegion="polite">
          {t('rewards.redeem.cancelFailed')}
        </Text>
      ) : null}
      <Button
        variant="text"
        label={t('rewards.redeem.cancel')}
        loading={cancel.isPending}
        onPress={() =>
          cancel.mutate(code.redemptionId, {
            onSuccess: (final) =>
              final === 'confirmed' ? setClaimedByCancel(true) : close(code.rewardId),
          })
        }
      />
    </View>
  );
}

/** Modal with the QR code, six digits and 5:00 on the server clock. Closing keeps the code. */
export function RedeemScreen({ rewardId }: { rewardId: string }) {
  const { t } = useTranslation();
  const { spacing, typography, sizes } = useTheme();
  const labels = useRewardLabels();
  const active = useActiveCode(rewardId);
  const regenerate = useStartRedemption(rewardId);
  useForgetCodeOnClose(rewardId);

  const error = regenerate.error ?? active.error;
  const showError = error !== null && !regenerate.isPending && (regenerate.isError || !active.data);

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={[styles.header, { paddingHorizontal: spacing.md }]}>
        <IconButton
          icon={XIcon}
          accessibilityLabel={t('common.close')}
          onPress={() => close(rewardId)}
        />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.screen, gap: spacing.lg, flexGrow: 1 }}>
        {active.data && !showError ? (
          <>
            <Text variant="title" align="center">
              {active.data.code.rewardTitle}
            </Text>
            <RunningCode
              key={active.data.code.redemptionId}
              active={active.data}
              onRegenerate={() => regenerate.start()}
              regenerating={regenerate.isPending}
            />
          </>
        ) : showError ? (
          <RedeemOutcome
            kind="failed"
            message={labels.redeemError(error)}
            onRetry={RETRYABLE.has(redeemErrorKey(error?.reason)) ? () => regenerate.start() : null}
            retrying={regenerate.isPending}
            onClose={() => close(rewardId)}
          />
        ) : (
          <View
            accessible
            accessibilityLabel={t('rewards.redeem.preparing')}
            style={[styles.center, { gap: spacing.lg }]}
          >
            <Skeleton width={sizes.rewardQr} height={sizes.rewardQr} radius="card" />
            <Skeleton width="50%" height={typography.number.lineHeight} />
            <Text variant="secondary">{t('rewards.redeem.preparing')}</Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'flex-end' },
  center: { alignItems: 'center' },
});
