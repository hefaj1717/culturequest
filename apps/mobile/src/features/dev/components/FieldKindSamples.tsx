import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SearchField, TextField, type TextFieldKind } from '@/ui';

import { DevSection } from './DevSection';

type SampleKind = Exclude<TextFieldKind, 'search'>;

/**
 * Every field kind filled with Polish letters and descenders (ą, ę, g, j, y), to check on a phone
 * that the text is centred and nothing is clipped – also with a larger system text size.
 */
export function FieldKindSamples() {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<SampleKind, string>>(() => ({
    text: t('dev.fieldSampleText'),
    email: t('dev.fieldSampleEmail'),
    password: t('dev.fieldSamplePassword'),
    newPassword: t('dev.fieldSamplePassword'),
    otp: '402913',
    name: t('dev.fieldSampleName'),
  }));
  const [search, setSearch] = useState(() => t('dev.fieldSampleSearch'));

  const field = (kind: SampleKind, label: string) => (
    <TextField
      key={kind}
      kind={kind}
      label={label}
      value={values[kind]}
      onChangeText={(value) => setValues((current) => ({ ...current, [kind]: value }))}
    />
  );

  return (
    <DevSection title={t('dev.sectionFieldKinds')}>
      {field('text', t('dev.fieldText'))}
      {field('email', t('auth.fields.email'))}
      {field('password', t('auth.fields.password'))}
      {field('newPassword', t('auth.fields.newPassword'))}
      {field('otp', t('auth.fields.code'))}
      {field('name', t('onboarding.name.label'))}
      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder={t('discover.searchPlaceholder')}
      />
      <TextField
        kind="text"
        label={t('dev.fieldText')}
        value={t('dev.fieldSampleText')}
        onChangeText={() => undefined}
        error={t('validation.generic')}
      />
    </DevSection>
  );
}
