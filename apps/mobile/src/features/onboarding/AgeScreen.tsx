import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button, Checkbox, Text } from '@/ui';

import { useConfirmAge } from './hooks';

/** For Apple / Google sign-ups, which never saw the "16+" box on the sign-up form. */
export function AgeScreen({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const confirm = useConfirmAge();
  const [checked, setChecked] = useState(false);
  const [showError, setShowError] = useState(false);

  return (
    <AuthLayout title={t('onboarding.age.title')} lead={t('onboarding.age.lead')}>
      <Checkbox
        label={t('auth.signUp.age')}
        checked={checked}
        onChange={(value) => {
          setChecked(value);
          setShowError(false);
        }}
        error={showError ? t('validation.ageRequired') : undefined}
      />
      {confirm.isError ? (
        <Text variant="secondary" color="danger" accessibilityRole="alert">
          {t('common.errorBody')}
        </Text>
      ) : null}
      <Button
        fullWidth
        label={t('onboarding.next')}
        loading={confirm.isPending}
        onPress={() => {
          if (!checked) {
            setShowError(true);
            return;
          }
          confirm.mutate(undefined, { onSuccess: onDone });
        }}
      />
    </AuthLayout>
  );
}
