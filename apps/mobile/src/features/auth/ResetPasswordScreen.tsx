import { resetPasswordSchema, type ResetPasswordInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button, FormTextField } from '@/ui';

import { AuthLayout } from './components/AuthLayout';
import { FormError } from './components/FormError';
import { useResetPassword } from './hooks';

/** Code from the e-mail plus the new password; on success the user is signed in. */
export function ResetPasswordScreen({ email }: { email: string }) {
  const { t } = useTranslation();
  const reset = useResetPassword();
  const { control, handleSubmit } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: '', password: '' },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () => void handleSubmit((values) => reset.mutate({ email, ...values }))();

  return (
    <AuthLayout title={t('auth.reset.title')} lead={t('auth.reset.lead', { email })}>
      <FormTextField control={control} name="code" code label={t('auth.fields.code')} />
      <FormTextField
        control={control}
        name="password"
        password
        label={t('auth.fields.newPassword')}
        hint={t('auth.fields.passwordHint')}
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />
      <FormError error={reset.error} />
      <Button fullWidth label={t('auth.reset.submit')} loading={reset.isPending} onPress={submit} />
    </AuthLayout>
  );
}
