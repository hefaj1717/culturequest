import { Screen } from '@/ui';

import { ButtonSamples } from './components/ButtonSamples';
import { CardSamples } from './components/CardSamples';
import { ChipSamples } from './components/ChipSamples';
import { FieldKindSamples } from './components/FieldKindSamples';
import { FormSamples } from './components/FormSamples';
import { ImageSamples } from './components/ImageSamples';
import { MockModeSwitcher } from './components/MockModeSwitcher';
import { NavigationSamples } from './components/NavigationSamples';
import { SheetSample } from './components/SheetSample';
import { StateSamples } from './components/StateSamples';
import { TextSamples } from './components/TextSamples';
import { ThemeSwitcher } from './components/ThemeSwitcher';

/** Every ui/ component in one place. Switch themes at the top to check light and dark. */
export function ComponentGallery() {
  return (
    <Screen scroll edges={['bottom']}>
      <ThemeSwitcher />
      <MockModeSwitcher />
      <FieldKindSamples />
      <TextSamples />
      <ButtonSamples />
      <ChipSamples />
      <FormSamples />
      <CardSamples />
      <NavigationSamples />
      <ImageSamples />
      <StateSamples />
      <SheetSample />
    </Screen>
  );
}
