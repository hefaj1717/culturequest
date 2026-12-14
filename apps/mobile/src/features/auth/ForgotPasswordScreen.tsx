import { forgotPasswordSchema, type ForgotPasswordInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button, FormTextField } from '@/ui';

import { AuthLayout } from './components/AuthLayout';
import { Captcha } from './components/Captcha';
import { FormError } from './components/FormError';
import { useRequestPasswordReset } from './hooks';
import { useCaptcha } from './useCaptcha';

export function ForgotPasswordScreen({ initialEmail }: { initialEmail: string }) {
  const { t } = useTranslation();
  const captcha = useCaptcha();
  const request = useRequestPasswordReset();
  const { control, handleSubmit } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit(({ email }) =>
      request.mutate(
        { email, captchaToken: captcha.token },
        {
          onSettled: captcha.consumed,
          // Same answer whether the account exists or not – the e-mail says nothing about it.
          onSuccess: () => router.push({ pathname: '/reset-password', params: { email } }),
        },
      ),
    )();

  return (
    <AuthLayout title={t('auth.forgot.title')} lead={t('auth.forgot.lead')}>
      <FormTextField
        control={control}
        name="email"
        label={t('auth.fields.email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        onSubmitEditing={submit}
      />
      <Captcha resetKey={captcha.resetKey} onToken={captcha.onToken} />
      <FormError error={request.error} />
      <Button
        fullWidth
        label={t('auth.forgot.submit')}
        loading={request.isPending}
        disabled={!captcha.ready}
        onPress={submit}
      />
    </AuthLayout>
  );
}
