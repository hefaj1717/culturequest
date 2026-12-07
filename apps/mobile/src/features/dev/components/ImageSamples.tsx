import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Image } from '@/ui';

import { DevSection } from './DevSection';

/**
 * Dev-only sample: "Lublin 2024, zamek od frontu" by Bartek z Polski, Wikimedia Commons, CC0.
 * Real photos come from Supabase Storage with a blurhash computed at upload.
 */
const SAMPLE_PHOTO =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Lublin_2024%2C_zamek_od_frontu.jpg/960px-Lublin_2024%2C_zamek_od_frontu.jpg';
/** Generic warm-toned blurhash, only to demonstrate the loading placeholder. */
const SAMPLE_BLURHASH = 'LGF5]+Yk^6#M@-5c,1J5@[or[Q6.';

export function ImageSamples() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const place = t('dev.imagePlace');

  return (
    <DevSection title={t('dev.sectionImages')}>
      <Image uri={SAMPLE_PHOTO} blurhash={SAMPLE_BLURHASH} placeName={place} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Image placeName={place} aspectRatio={1} />
        </View>
        <View style={{ flex: 1 }}>
          <Image placeName={t('dev.listItemTitle')} aspectRatio={1} />
        </View>
      </View>
    </DevSection>
  );
}
