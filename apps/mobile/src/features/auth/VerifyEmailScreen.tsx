import { verifyEmailSchema, type VerifyEmailInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button, FormTextField, Text } from '@/ui';

import { AuthLayout } from './components/AuthLayout';
import { Captcha } from './components/Captcha';
import { FormError } from './components/FormError';
import { useResendSignUpCode, useVerifySignUpCode } from './hooks';
import { useCaptcha } from './useCaptcha';

/** Step between sign-up and onboarding: the 6-digit code from the e-mail. */
export function VerifyEmailScreen({ email }: { email: string }) {
  const { t } = useTranslation();
  const captcha = useCaptcha();
  const verify = useVerifySignUpCode();
  const resend = useResendSignUpCode();
  const { control, handleSubmit } = useForm<VerifyEmailInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: '' },
  });

  // On success Supabase signs the user in and the root layout moves on to onboarding.
  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () => void handleSubmit(({ code }) => verify.mutate({ email, code }))();

  return (
    <AuthLayout title={t('auth.verify.title')} lead={t('auth.verify.lead', { email })}>
      <FormTextField
        control={control}
        name="code"
        kind="otp"
        label={t('auth.fields.code')}
        onSubmitEditing={submit}
      />
      <FormError error={verify.error} />
      <Button
        fullWidth
        label={t('auth.verify.submit')}
        loading={verify.isPending}
        onPress={submit}
      />
      <Captcha resetKey={captcha.resetKey} onToken={captcha.onToken} />
      <Button
        variant="text"
        label={t('auth.verify.resend')}
        loading={resend.isPending}
        disabled={!captcha.ready}
        onPress={() =>
          resend.mutate({ email, captchaToken: captcha.token }, { onSettled: captcha.consumed })
        }
      />
      {resend.isSuccess ? <Text variant="secondary">{t('auth.verify.resent')}</Text> : null}
      <FormError error={resend.error} />
    </AuthLayout>
  );
}
