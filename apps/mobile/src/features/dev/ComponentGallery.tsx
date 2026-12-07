import { Screen } from '@/ui';

import { ButtonSamples } from './components/ButtonSamples';
import { CardSamples } from './components/CardSamples';
import { ChipSamples } from './components/ChipSamples';
import { ImageSamples } from './components/ImageSamples';
import { SheetSample } from './components/SheetSample';
import { StateSamples } from './components/StateSamples';
import { TextSamples } from './components/TextSamples';
import { ThemeSwitcher } from './components/ThemeSwitcher';

/** Every ui/ component in one place. Switch themes at the top to check light and dark. */
export function ComponentGallery() {
  return (
    <Screen scroll edges={['bottom']}>
      <ThemeSwitcher />
      <TextSamples />
      <ButtonSamples />
      <ChipSamples />
      <CardSamples />
      <ImageSamples />
      <StateSamples />
      <SheetSample />
    </Screen>
  );
}
