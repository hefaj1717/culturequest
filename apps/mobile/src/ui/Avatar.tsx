import { Image as ExpoImage } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface AvatarProps {
  name: string;
  uri?: string | null;
}

/** First letters of the first two words: "Tomek Wiśniewski" → "TW". */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase())
    .join('');
}

/**
 * Round 64 pt avatar: the photo, or initials on a calm plate. Decorative – the name is shown next to it.
 * The 1 px `border` outline marks the circle: `surfaceAlt` alone nearly vanishes on the light background.
 */
export function Avatar({ name, uri }: AvatarProps) {
  const { colors, sizes, radius } = useTheme();
  const frame = {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radius.pill,
    borderWidth: sizes.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  };

  return (
    <View
      testID="avatar"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.frame, frame]}
    >
      {uri ? (
        <ExpoImage source={{ uri }} contentFit="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <Text variant="heading" color="textSecondary">
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
