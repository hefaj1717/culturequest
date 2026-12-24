import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isRewardQrPayload } from '@/features/rewards/logic';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { parseQrPayload } from '../logic';
import type { ScannedCode } from '../types';
import { CheckInStep } from './CheckInStep';
import { ScannerControls } from './ScannerControls';

export interface ScannerViewProps {
  /** False while a scanned code is being checked: the preview stays, reading stops. */
  active: boolean;
  /** Line shown over the preview while waiting ("Sprawdzamy, czy jesteś przy wejściu"). */
  busyLabel: string | null;
  onCode: (code: ScannedCode) => void;
  onClose: () => void;
}

const HINT_MS = 3000;

/** Full-screen camera with a QR frame. Asks for the camera itself: the purpose is obvious here. */
export function ScannerView({ active, busyLabel, onCode, onClose }: ScannerViewProps) {
  const { t } = useTranslation();
  const { colors, spacing, radius, sizes } = useTheme();
  const { width } = useWindowDimensions();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  // A code that is not a check-in: a foreign one (menu, ticket) or a reward code from our app.
  const [hint, setHint] = useState<'foreign' | 'reward' | null>(null);
  const lastForeign = useRef<string | null>(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.status === 'undetermined') {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  if (!permission) return null;
  if (!permission.granted) {
    const canAsk = permission.canAskAgain;
    return (
      <CheckInStep
        title={t('checkIn.camera.title')}
        lead={t(canAsk ? 'checkIn.camera.lead' : 'checkIn.camera.blocked')}
        action={{
          label: t(canAsk ? 'checkIn.camera.allow' : 'checkIn.openSettings'),
          onPress: () => void (canAsk ? requestPermission() : Linking.openSettings()),
        }}
        secondary={{ label: t('common.close'), onPress: onClose }}
      />
    );
  }

  const frame = Math.round(width * sizes.scannerFrameFraction);
  const onCamera = { color: colors.onCamera };

  return (
    <View style={styles.fill}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={
          active
            ? ({ data }) => {
                const code = parseQrPayload(data);
                if (code) {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onCode(code);
                } else if (lastForeign.current !== data) {
                  // A menu link or a ticket: say it once, keep scanning.
                  lastForeign.current = data;
                  setHint(isRewardQrPayload(data) ? 'reward' : 'foreign');
                }
              }
            : undefined
        }
      />
      <SafeAreaView edges={['top', 'bottom']} style={[styles.fill, { padding: spacing.screen }]}>
        <ScannerControls
          torch={torch}
          onToggleTorch={() => setTorch((on) => !on)}
          onClose={onClose}
        />
        <View style={[styles.center, { gap: spacing.lg }]}>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('checkIn.frameLabel')}
            style={{
              width: frame,
              height: frame,
              borderRadius: radius.card,
              borderWidth: sizes.scannerFrameBorder,
              borderColor: colors.onCamera,
            }}
          />
          <View
            style={{
              backgroundColor: colors.cameraOverlay,
              borderRadius: radius.button,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              gap: spacing.xs,
              alignItems: 'center',
            }}
          >
            {busyLabel ? <ActivityIndicator color={colors.onCamera} /> : null}
            <Text variant="body" align="center" style={onCamera} accessibilityLiveRegion="polite">
              {busyLabel ??
                (hint === 'reward'
                  ? t('checkIn.rewardCode')
                  : hint === 'foreign'
                    ? t('checkIn.notOurCode')
                    : t('checkIn.caption'))}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
