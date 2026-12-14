import { useCallback, useRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { SheetHeader } from './SheetHeader';
import type { TextRef } from './Text';
import { useSheetAnimation } from './useSheetAnimation';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /**
   * Content may be taller than the screen (e.g. a list of events). The body scrolls from the
   * top and only the handle and title drag the sheet down, so scrolling never closes it.
   */
  scrollable?: boolean;
}

/**
 * Bottom sheet for filters and confirmations. Closes by dragging down, tapping the backdrop,
 * the close button or the Android back button. Moves screen-reader focus to the title on open.
 */
export function Sheet({ visible, onClose, title, children, scrollable = false }: SheetProps) {
  const { colors, radius, spacing, elevation } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const titleRef = useRef<TextRef>(null);

  const focusTitle = useCallback(() => {
    if (titleRef.current) AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
  }, []);

  const { mounted, pan, onLayout, sheetStyle, backdropStyle } = useSheetAnimation({
    visible,
    onClose,
    onOpened: focusTitle,
  });

  const sheetProps = {
    accessibilityViewIsModal: true,
    accessibilityHint: t('sheet.dismissHint'),
    onLayout,
    style: [
      styles.sheet,
      elevation.sheet,
      {
        maxHeight: windowHeight - insets.top - spacing.xl,
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.sheet,
        borderTopRightRadius: radius.sheet,
        paddingHorizontal: spacing.screen,
        paddingBottom: insets.bottom + spacing.xl,
      },
      sheetStyle,
    ],
  };

  const header = <SheetHeader title={title} titleRef={titleRef} onClose={onClose} />;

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

        {scrollable ? (
          <Animated.View {...sheetProps}>
            <GestureDetector gesture={pan}>
              <View collapsable={false}>{header}</View>
            </GestureDetector>
            <ScrollView testID="sheet-body" style={styles.body} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </Animated.View>
        ) : (
          <GestureDetector gesture={pan}>
            <Animated.View {...sheetProps}>
              {header}
              {children}
            </Animated.View>
          </GestureDetector>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  body: { flexGrow: 0, flexShrink: 1 },
});
