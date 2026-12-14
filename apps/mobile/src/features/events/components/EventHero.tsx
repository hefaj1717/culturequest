import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { ExportIcon } from 'phosphor-react-native/src/icons/Export';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { IconButton, Image } from '@/ui';

import type { EventListItem } from '../types';

interface EventHeroProps {
  event: Pick<EventListItem, 'title' | 'imageUrl' | 'imageBlurhash' | 'venue'>;
  onBack: () => void;
  onShare: () => void;
}

/**
 * Full-width photo (about 40% of the screen) with back and share on round plates. The list
 * thumbnail used the same URL, so expo-image shows it from cache at once.
 */
export function EventHero({ event, onBack, onShare }: EventHeroProps) {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.round(height * sizes.heroFraction);

  return (
    <View>
      <Image
        uri={event.imageUrl}
        blurhash={event.imageBlurhash}
        placeName={event.venue.name}
        accessibilityLabel={event.title}
        aspectRatio={width / heroHeight}
        style={styles.flat}
      />
      <View
        style={[styles.buttons, { top: insets.top + spacing.xs, paddingHorizontal: spacing.md }]}
      >
        <IconButton
          onImage
          icon={ArrowLeftIcon}
          accessibilityLabel={t('common.back')}
          onPress={onBack}
        />
        <IconButton
          onImage
          icon={ExportIcon}
          accessibilityLabel={t('events.details.share')}
          onPress={onShare}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flat: { borderRadius: 0 },
  buttons: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
