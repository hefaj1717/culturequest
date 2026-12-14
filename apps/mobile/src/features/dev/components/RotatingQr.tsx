import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { ErrorState, Skeleton, Text } from '@/ui';

import { QrPayloadError } from '../api';
import { useQrPayload } from '../hooks';
import type { QrTarget } from '../types';

const MAX_QR = 320;

/** The entrance code, as the organizer panel will show it: changes every 30 seconds. */
export function RotatingQr({ target }: { target: QrTarget }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const now = useNow(1000);
  const qr = useQrPayload(target);
  const size = Math.min(MAX_QR, width - spacing.screen * 2 - spacing.md * 2);

  if (qr.isPending) return <Skeleton width={size} height={size} radius="card" />;
  if (qr.isError) {
    const reason = qr.error instanceof QrPayloadError ? qr.error.reason : null;
    return reason ? (
      <Text variant="body" color="danger">
        {t('dev.qr.refused', { reason })}
      </Text>
    ) : (
      <ErrorState onRetry={() => void qr.refetch()} retrying={qr.isFetching} />
    );
  }

  const seconds = Math.max(
    0,
    Math.ceil((new Date(qr.data.refreshAt).getTime() - now.getTime()) / 1000),
  );
  return (
    <View style={[styles.center, { gap: spacing.sm }]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('dev.qr.codeLabel', { title: target.title })}
        style={{ backgroundColor: colors.qrLight, padding: spacing.md, borderRadius: radius.card }}
      >
        <QRCode
          value={qr.data.payload}
          size={size}
          color={colors.qrDark}
          backgroundColor={colors.qrLight}
        />
      </View>
      <Text variant="secondary" style={styles.tabular}>
        {t('dev.qr.nextCode', { seconds })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
});
