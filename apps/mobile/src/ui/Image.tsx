import { Image as ExpoImage } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface ImageProps {
  uri?: string | null;
  /** Stored with the photo at upload time; shown blurred while the image loads. */
  blurhash?: string | null;
  /** Shown on the calm fallback plate when there is no photo. Never a stock image. */
  placeName: string;
  /** Describes the photo for screen readers. Defaults to the place name. */
  accessibilityLabel?: string;
  aspectRatio?: number;
  /** Small thumbnails: the fallback plate uses caption text and tighter padding. */
  compact?: boolean;
  /** Applied to the frame (size, radius, margins). */
  style?: StyleProp<ViewStyle>;
}

export function Image({
  uri,
  blurhash,
  placeName,
  accessibilityLabel,
  aspectRatio = 16 / 9,
  compact = false,
  style,
}: ImageProps) {
  const { colors, radius, spacing, motion } = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(uri) && !failed;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        showPhoto ? (accessibilityLabel ?? placeName) : t('common.noPhoto', { place: placeName })
      }
      style={[
        styles.frame,
        { aspectRatio, borderRadius: radius.image, backgroundColor: colors.surfaceAlt },
        style,
      ]}
    >
      {showPhoto && uri ? (
        <ExpoImage
          source={{ uri }}
          placeholder={blurhash ? { blurhash } : undefined}
          placeholderContentFit="cover"
          contentFit="cover"
          transition={reduceMotion ? 0 : motion.durationFast}
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Calm plate with the place name – never a repeated stock photo.
        <View style={[styles.plate, { padding: compact ? spacing.xxs : spacing.md }]}>
          <Text
            variant={compact ? 'caption' : 'itemTitle'}
            color="textSecondary"
            align="center"
            numberOfLines={3}
          >
            {placeName}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  plate: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
