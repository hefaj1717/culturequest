import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { useScreenBanner } from './ScreenBanner';

export interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a ScrollView. Lists should pass `false` and use FlashList instead. */
  scroll?: boolean;
  /** Apply the 20 pt horizontal screen margin. */
  padded?: boolean;
  /** Safe-area edges. Tab screens skip `bottom` – the tab bar handles it. */
  edges?: Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = ['top'],
  contentContainerStyle,
}: ScreenProps) {
  const { colors, spacing, scheme } = useTheme();
  const padding: ViewStyle = padded ? { paddingHorizontal: spacing.screen } : {};
  const banner = useScreenBanner();

  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors.background }]}>
      {/* Dark icons on the light background, light icons on the dark one. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* Full-bleed screens (photo under the status bar) place the banner themselves. */}
      {edges.includes('top') ? banner : null}
      {scroll ? (
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[padding, { paddingBottom: spacing.xxl }, contentContainerStyle]}
          contentInsetAdjustmentBehavior="automatic"
          // Forms: a tap on a button works while the keyboard is open, and the field stays visible.
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, padding, contentContainerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
