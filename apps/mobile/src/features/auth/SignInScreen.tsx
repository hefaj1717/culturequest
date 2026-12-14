import { signInSchema, type SignInInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, FormTextField, Text } from '@/ui';

import { AuthLayout } from './components/AuthLayout';
import { Captcha } from './components/Captcha';
import { FormError } from './components/FormError';
import { SocialButtons } from './components/SocialButtons';
import { toAuthFlowError } from './errors';
import { useSignIn } from './hooks';
import { useSessionStore } from './sessionStore';
import { useCaptcha } from './useCaptcha';

export function SignInScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const captcha = useCaptcha();
  const signIn = useSignIn();
  const enterDevBypass = useSessionStore((state) => state.enterDevBypass);
  const { control, handleSubmit, getValues } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit((values) =>
      signIn.mutate(
        { ...values, captchaToken: captcha.token },
        {
          onSettled: captcha.consumed,
          onError: (error) => {
            // Signed up but never typed the code: take them back to it.
            if (toAuthFlowError(error).key === 'emailNotConfirmed') {
              router.push({ pathname: '/verify-email', params: { email: values.email } });
            }
          },
        },
      ),
    )();

  return (
    <AuthLayout title={t('auth.signIn.title')} lead={t('auth.signIn.lead')}>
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
        label={t('auth.fields.password')}
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      <Button
        variant="text"
        label={t('auth.signIn.forgot')}
        onPress={() =>
          router.push({ pathname: '/forgot-password', params: { email: getValues('email') } })
        }
      />
      <Captcha resetKey={captcha.resetKey} onToken={captcha.onToken} />
      <FormError error={signIn.error} />
      <Button
        fullWidth
        label={t('auth.signIn.submit')}
        loading={signIn.isPending}
        disabled={!captcha.ready}
        onPress={submit}
      />
      <SocialButtons />
      <View style={{ gap: spacing.xxs, marginTop: spacing.md }}>
        <Text variant="secondary">{t('auth.signIn.noAccount')}</Text>
        <Button
          variant="outline"
          fullWidth
          label={t('auth.signIn.createAccount')}
          onPress={() => router.push('/sign-up')}
        />
      </View>
      {__DEV__ ? (
        <Button variant="text" label={t('auth.devBypass')} onPress={enterDevBypass} />
      ) : null}
    </AuthLayout>
  );
}
