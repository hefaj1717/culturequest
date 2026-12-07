import { XIcon } from 'phosphor-react-native/src/icons/X';
import { useCallback, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Text, type TextRef } from './Text';
import { useSheetAnimation } from './useSheetAnimation';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * Bottom sheet for filters and confirmations. Closes by dragging down, tapping the backdrop,
 * the close button or the Android back button. Moves screen-reader focus to the title on open.
 */
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { colors, radius, spacing, sizes, elevation, motion } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const titleRef = useRef<TextRef>(null);

  const focusTitle = useCallback(() => {
    if (titleRef.current) AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
  }, []);

  const { mounted, pan, onLayout, sheetStyle, backdropStyle } = useSheetAnimation({
    visible,
    onClose,
    onOpened: focusTitle,
  });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Modals render outside the app root, so gestures need their own root view. */}
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, backdropStyle]}
        >
          <Pressable
            style={styles.fill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityViewIsModal
            accessibilityHint={t('sheet.dismissHint')}
            onLayout={onLayout}
            style={[
              styles.sheet,
              elevation.sheet,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.sheet,
                borderTopRightRadius: radius.sheet,
                paddingHorizontal: spacing.screen,
                paddingBottom: insets.bottom + spacing.xl,
              },
              sheetStyle,
            ]}
          >
            <View
              style={[
                styles.handle,
                {
                  width: sizes.sheetHandleWidth,
                  height: sizes.sheetHandleHeight,
                  borderRadius: radius.pill,
                  backgroundColor: colors.border,
                  marginVertical: spacing.xs,
                },
              ]}
            />
            <View style={[styles.header, { marginBottom: spacing.md }]}>
              <Text ref={titleRef} variant="heading" style={styles.title}>
                {title}
              </Text>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                hitSlop={spacing.xs}
                style={({ pressed }) => [
                  styles.close,
                  { width: sizes.hitTarget, height: sizes.hitTarget },
                  { opacity: pressed ? motion.pressedOpacity : 1 },
                ]}
              >
                <XIcon size={sizes.iconButton} color={colors.text} weight="regular" />
              </Pressable>
            </View>
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  handle: { alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  close: { alignItems: 'center', justifyContent: 'center' },
});
