import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Checkbox, TextField } from '@/ui';

import { DevSection } from './DevSection';

/** Fields in every state: empty, with hint, with error, password and code. */
export function FormSamples() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState(false);

  return (
    <DevSection title={t('dev.sectionForms')}>
      <TextField
        label={t('auth.fields.email')}
        value={email}
        onChangeText={setEmail}
        kind="email"
      />
      <TextField
        label={t('auth.fields.newPassword')}
        hint={t('auth.fields.passwordHint')}
        value={password}
        onChangeText={setPassword}
        kind="newPassword"
      />
      <TextField label={t('auth.fields.code')} value={code} onChangeText={setCode} kind="otp" />
      <TextField
        label={t('auth.fields.email')}
        value="ola@"
        onChangeText={() => undefined}
        kind="email"
        error={t('validation.emailInvalid')}
      />
      <Checkbox label={t('auth.signUp.age')} checked={checked} onChange={setChecked} />
      <Checkbox
        label={t('auth.signUp.age')}
        checked={false}
        onChange={() => undefined}
        error={t('validation.ageRequired')}
      />
    </DevSection>
  );
}
