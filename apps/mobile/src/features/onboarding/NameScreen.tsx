import { firstNameFormSchema, type FirstNameInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button, FormTextField, Text } from '@/ui';

import { useSaveFirstName } from './hooks';

/** Step 2 of e-mail sign-up: the name used in "Dobry wieczór, Ola". */
export function NameScreen({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const save = useSaveFirstName();
  const { control, handleSubmit } = useForm<FirstNameInput>({
    resolver: zodResolver(firstNameFormSchema),
    defaultValues: { firstName: '' },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit(({ firstName }) => save.mutate(firstName, { onSuccess: onDone }))();

  return (
    <AuthLayout title={t('onboarding.name.title')} lead={t('onboarding.name.lead')}>
      <FormTextField
        control={control}
        name="firstName"
        label={t('onboarding.name.label')}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        onSubmitEditing={submit}
      />
      {save.isError ? (
        <Text variant="secondary" color="danger" accessibilityRole="alert">
          {t('common.errorBody')}
        </Text>
      ) : null}
      <Button fullWidth label={t('onboarding.next')} loading={save.isPending} onPress={submit} />
    </AuthLayout>
  );
}
