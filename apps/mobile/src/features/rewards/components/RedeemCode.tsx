import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { rewardQrPayload } from '../logic';
import { formatCountdown, spokenCode } from '../redeemLogic';

interface RedeemCodeProps {
  code: string;
  secondsLeft: number;
}

/**
 * Dark on white in both themes (scanners need the contrast), six big digits for typing, and the
 * time left. Screen readers get the digits one by one; the countdown is not a live region, so
 * it is read only when focused, not every second.
 */
export function RedeemCode({ code, secondsLeft }: RedeemCodeProps) {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography, sizes } = useTheme();
  const { width } = useWindowDimensions();
  const size = Math.min(sizes.rewardQr, width - spacing.screen * 2 - spacing.md * 2);

  return (
    <View style={[styles.center, { gap: spacing.lg }]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('rewards.redeem.qrLabel')}
        style={{ backgroundColor: colors.qrLight, padding: spacing.md, borderRadius: radius.card }}
      >
        <QRCode
          value={rewardQrPayload(code)}
          size={size}
          color={colors.qrDark}
          backgroundColor={colors.qrLight}
        />
      </View>
      <Text
        variant="number"
        align="center"
        accessibilityLabel={t('rewards.redeem.codeLabel', { digits: spokenCode(code) })}
        style={{ letterSpacing: spacing.xs }}
      >
        {code}
      </Text>
      <Text variant="body" align="center" style={{ fontVariant: typography.number.fontVariant }}>
        {t('rewards.redeem.validFor', { time: formatCountdown(secondsLeft) })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center' } });
