import * as Haptics from 'expo-haptics';
import type { Icon } from 'phosphor-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { useTheme, type ColorToken } from '@/theme';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'text' | 'danger' | 'dangerText';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /**
   * Only one filled button (primary, accent or danger) per screen. `accent` = the main action;
   * `danger` / `dangerText` only for what cannot be undone (deleting the account).
   */
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: Icon;
  /** Light tap feedback – reserve for meaningful actions (check-in, claim). */
  haptic?: boolean;
  fullWidth?: boolean;
}

const VARIANT_COLORS: Record<
  ButtonVariant,
  { bg: ColorToken | null; fg: ColorToken; border: ColorToken | null }
> = {
  primary: { bg: 'primary', fg: 'onPrimary', border: null },
  accent: { bg: 'accent', fg: 'onAccent', border: null },
  outline: { bg: null, fg: 'primary', border: 'primary' },
  text: { bg: null, fg: 'primary', border: null },
  danger: { bg: 'danger', fg: 'onAccent', border: null },
  dangerText: { bg: null, fg: 'danger', border: null },
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon: IconComponent,
  haptic = false,
  fullWidth = false,
  onPress,
  ...rest
}: ButtonProps) {
  const { colors, spacing, radius, sizes, motion } = useTheme();
  const scheme = VARIANT_COLORS[variant];
  const fg = colors[scheme.fg];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={(event) => {
        if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(event);
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: sizes.buttonHeight,
          borderRadius: radius.button,
          paddingHorizontal:
            variant === 'text' || variant === 'dangerText' ? spacing.xs : spacing.lg,
          backgroundColor: scheme.bg ? colors[scheme.bg] : 'transparent',
          borderColor: scheme.border ? colors[scheme.border] : 'transparent',
          borderWidth: scheme.border ? sizes.hairline : 0,
          opacity: disabled ? motion.disabledOpacity : pressed ? motion.pressedOpacity : 1,
        },
        fullWidth ? styles.fullWidth : styles.hug,
      ]}
      {...rest}
    >
      {/* Label stays in the layout while loading, so the button keeps its width. */}
      <View style={[styles.content, { gap: spacing.xs, opacity: loading ? 0 : 1 }]}>
        {IconComponent ? (
          <IconComponent size={sizes.iconButton} color={fg} weight="regular" />
        ) : null}
        <Text variant="label" style={{ color: fg }} numberOfLines={1}>
          {label}
        </Text>
      </View>
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={fg} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  hug: { alignSelf: 'flex-start' },
});
