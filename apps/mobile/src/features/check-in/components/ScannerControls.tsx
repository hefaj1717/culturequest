import { XIcon } from 'phosphor-react-native/src/icons/X';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

export interface ScannerControlsProps {
  torch: boolean;
  onToggleTorch: () => void;
  onClose: () => void;
}

/** Close (icon) and torch (words: no icon for it in our set) over the camera preview. */
export function ScannerControls({ torch, onToggleTorch, onClose }: ScannerControlsProps) {
  const { t } = useTranslation();
  const { colors, spacing, radius, sizes, motion } = useTheme();
  const plate = {
    minHeight: sizes.hitTarget,
    minWidth: sizes.hitTarget,
    borderRadius: radius.pill,
    backgroundColor: colors.cameraOverlay,
  };
  const torchLabel = t(torch ? 'checkIn.torchOff' : 'checkIn.torchOn');

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={({ pressed }) => [
          styles.center,
          plate,
          { opacity: pressed ? motion.pressedOpacity : 1 },
        ]}
      >
        <XIcon size={sizes.iconButton} color={colors.onCamera} weight="regular" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={torchLabel}
        onPress={onToggleTorch}
        style={({ pressed }) => [
          styles.center,
          plate,
          { paddingHorizontal: spacing.md, opacity: pressed ? motion.pressedOpacity : 1 },
        ]}
      >
        <Text variant="label" style={{ color: colors.onCamera }}>
          {torchLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
