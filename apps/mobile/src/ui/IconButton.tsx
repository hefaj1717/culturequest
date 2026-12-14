import type { Icon } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

export interface IconButtonProps {
  icon: Icon;
  /** Required – the icon has no visible words. */
  accessibilityLabel: string;
  onPress: () => void;
  /** Small dot, e.g. unread notifications. Primary colour – the accent means "happening now". */
  badge?: boolean;
  /** On a photo: a round, semi-transparent plate keeps the icon readable. */
  onImage?: boolean;
}

/** Icon-only button for back, search, close, notifications, share and settings. 44×44 target. */
export function IconButton({
  icon: IconComponent,
  accessibilityLabel,
  onPress,
  badge = false,
  onImage = false,
}: IconButtonProps) {
  const { colors, sizes, radius, motion } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          width: sizes.hitTarget,
          height: sizes.hitTarget,
          borderRadius: radius.pill,
          backgroundColor: onImage ? colors.scrim : undefined,
          opacity: pressed ? motion.pressedOpacity : 1,
        },
      ]}
    >
      <View>
        <IconComponent size={sizes.iconButton} color={colors.text} weight="regular" />
        {badge ? (
          <View
            style={[
              styles.badge,
              {
                width: sizes.liveDot,
                height: sizes.liveDot,
                borderRadius: radius.pill,
                backgroundColor: colors.primary,
                borderColor: colors.background,
                borderWidth: sizes.hairline,
              },
            ]}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: 0 },
});
