import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, EmptyState, ErrorState, Screen, SectionHeader, Skeleton, Text } from '@/ui';

import { CheckInLog } from './components/CheckInLog';
import { QrTargetList } from './components/QrTargetList';
import { RotatingQr } from './components/RotatingQr';
import { useQrAccess, useQrTargets } from './hooks';
import type { QrTarget } from './types';

/**
 * Development only, until the organizer panel (stage 9): an organizer or admin shows the
 * rotating entrance code on this phone; any account sees its own last check-in attempts.
 */
export function QrTestScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const access = useQrAccess();
  const canShow = access.data
    ? access.data.isAdmin || access.data.organizationIds.length > 0
    : false;
  const targets = useQrTargets(canShow ? access.data : undefined);
  const [selected, setSelected] = useState<QrTarget | null>(null);

  function codeSection() {
    if (access.isPending || (canShow && targets.isPending)) {
      return <Skeleton height={spacing.xxxl * 3} radius="card" />;
    }
    if (access.isError || targets.isError) {
      return (
        <ErrorState
          onRetry={() => void (access.isError ? access.refetch() : targets.refetch())}
          retrying={access.isFetching || targets.isFetching}
        />
      );
    }
    if (!canShow) {
      return (
        <Text variant="body" color="textSecondary">
          {t('dev.qr.noAccess')}
        </Text>
      );
    }
    if (selected) {
      return (
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xxs }}>
            <Text variant="secondary">
              {t(selected.kind === 'event' ? 'dev.qr.eventCode' : 'dev.qr.venueCode')}
            </Text>
            <Text variant="heading">{selected.title}</Text>
          </View>
          <RotatingQr target={selected} />
          <Button variant="text" label={t('dev.qr.change')} onPress={() => setSelected(null)} />
        </View>
      );
    }
    if (!targets.data || targets.data.length === 0)
      return <EmptyState message={t('dev.qr.empty')} />;
    return <QrTargetList targets={targets.data} onSelect={setSelected} />;
  }

  return (
    <Screen scroll edges={['bottom']}>
      <View style={{ gap: spacing.xl, paddingVertical: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={t('dev.qr.codeSection')} />
          {codeSection()}
        </View>
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={t('dev.log.title')} />
          <CheckInLog />
        </View>
      </View>
    </Screen>
  );
}
