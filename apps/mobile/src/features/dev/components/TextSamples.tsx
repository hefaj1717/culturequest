import { useTranslation } from 'react-i18next';

import { Text } from '@/ui';

import { DevSection } from './DevSection';

export function TextSamples() {
  const { t, i18n } = useTranslation();
  return (
    <DevSection title={t('dev.sectionText')}>
      <Text variant="display">{t('dev.sampleDisplay')}</Text>
      <Text variant="title">{t('dev.sampleTitle')}</Text>
      <Text variant="heading">{t('dev.sampleHeading')}</Text>
      <Text variant="itemTitle">{t('dev.sampleItemTitle')}</Text>
      <Text variant="body">{t('dev.sampleBody')}</Text>
      <Text variant="secondary">{t('dev.sampleSecondary')}</Text>
      <Text variant="label">{t('dev.sampleLabel')}</Text>
      <Text variant="caption">{t('dev.sampleCaption')}</Text>
      <Text variant="number">{(12480).toLocaleString(i18n.language)}</Text>
      <Text variant="body">{t('events.going', { count: 1 })}</Text>
      <Text variant="body">{t('events.going', { count: 34 })}</Text>
      <Text variant="body">{t('events.going', { count: 112 })}</Text>
    </DevSection>
  );
}
