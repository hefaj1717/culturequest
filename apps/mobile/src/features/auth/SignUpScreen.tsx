import { signUpSchema, type SignUpInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button, Checkbox, FormTextField } from '@/ui';

import { AuthLayout } from './components/AuthLayout';
import { Captcha } from './components/Captcha';
import { FormError } from './components/FormError';
import { SocialButtons } from './components/SocialButtons';
import { useSignUp } from './hooks';
import { useCaptcha } from './useCaptcha';

/** Step 1 of 2: e-mail and password (the name comes after the code, in onboarding). */
export function SignUpScreen() {
  const { t } = useTranslation();
  const captcha = useCaptcha();
  const signUp = useSignUp();
  const { control, handleSubmit } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', ageConfirmed: false },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit(({ email, password }) =>
      signUp.mutate(
        { email, password, captchaToken: captcha.token },
        {
          onSettled: captcha.consumed,
          onSuccess: () => router.push({ pathname: '/verify-email', params: { email } }),
        },
      ),
    )();

  return (
    <AuthLayout title={t('auth.signUp.title')} lead={t('auth.signUp.lead')}>
      <FormTextField
        control={control}
        name="email"
        label={t('auth.fields.email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <FormTextField
        control={control}
        name="password"
        password
        label={t('auth.fields.newPassword')}
        hint={t('auth.fields.passwordHint')}
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Controller
        control={control}
        name="ageConfirmed"
        render={({ field, fieldState }) => (
          <Checkbox
            label={t('auth.signUp.age')}
            checked={field.value}
            onChange={field.onChange}
            error={fieldState.error ? t('validation.ageRequired') : undefined}
          />
        )}
      />
      <Captcha resetKey={captcha.resetKey} onToken={captcha.onToken} />
      <FormError error={signUp.error} />
      <Button
        fullWidth
        label={t('auth.signUp.submit')}
        loading={signUp.isPending}
        disabled={!captcha.ready}
        onPress={submit}
      />
      <SocialButtons />
      <Button
        variant="text"
        label={t('auth.signUp.haveAccount')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}
      />
    </AuthLayout>
  );
}
