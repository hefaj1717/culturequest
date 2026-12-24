import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { IconButton, Image } from '@/ui';

import type { Reward } from '../types';

interface RewardHeroProps {
  reward: Pick<Reward, 'title' | 'imageUrl' | 'imageBlurhash' | 'partner'>;
  onBack: () => void;
}

/** Full-width photo, or the calm plate with the partner's name, and back on a round plate. */
export function RewardHero({ reward, onBack }: RewardHeroProps) {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  return (
    <View>
      <Image
        uri={reward.imageUrl}
        blurhash={reward.imageBlurhash}
        placeName={reward.partner.name}
        accessibilityLabel={reward.title}
        aspectRatio={width / Math.round(height * sizes.heroFraction)}
        style={styles.flat}
      />
      <View style={[styles.back, { top: insets.top + spacing.xs, left: spacing.md }]}>
        <IconButton
          onImage
          icon={ArrowLeftIcon}
          accessibilityLabel={t('common.back')}
          onPress={onBack}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flat: { borderRadius: 0 },
  back: { position: 'absolute' },
});
