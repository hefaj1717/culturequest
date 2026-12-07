import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui';

import { DevSection } from './DevSection';

const FAKE_SAVE_MS = 1500;

/** The gallery breaks the one-filled-button rule on purpose – it shows every variant. */
export function ButtonSamples() {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);

  const fakeSave = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), FAKE_SAVE_MS);
  };

  return (
    <DevSection title={t('dev.sectionButtons')}>
      <Button
        variant="accent"
        label={t('dev.buttonAccent')}
        haptic
        fullWidth
        onPress={() => undefined}
      />
      <Button
        variant="primary"
        label={t('dev.buttonPrimary')}
        loading={saving}
        onPress={fakeSave}
      />
      <Button
        variant="outline"
        label={t('dev.buttonOutline')}
        icon={MagnifyingGlassIcon}
        onPress={() => undefined}
      />
      <Button variant="text" label={t('dev.buttonText')} onPress={() => undefined} />
      <Button variant="primary" label={t('dev.buttonDisabled')} disabled />
      <Button variant="outline" label={t('dev.buttonLoading')} loading />
    </DevSection>
  );
}
