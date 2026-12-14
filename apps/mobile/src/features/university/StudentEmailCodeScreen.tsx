import { verifyEmailSchema, type VerifyEmailInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button, FormTextField, Text } from '@/ui';

import { UniversityErrorText } from './components/UniversityErrorText';
import { useRequestStudentEmailCode, useVerifyStudentEmailCode } from './hooks';

export interface StudentEmailCodeScreenProps {
  studentEmail: string;
  onDone: () => void;
  onSkip: () => void;
}

export function StudentEmailCodeScreen({
  studentEmail,
  onDone,
  onSkip,
}: StudentEmailCodeScreenProps) {
  const { t } = useTranslation();
  const verify = useVerifyStudentEmailCode();
  const resend = useRequestStudentEmailCode();
  const { control, handleSubmit, reset } = useForm<VerifyEmailInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: '' },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit(({ code }) => verify.mutate(code, { onSuccess: onDone }))();

  return (
    <AuthLayout
      title={t('university.code.title')}
      lead={t('university.code.lead', { email: studentEmail })}
    >
      <FormTextField
        control={control}
        name="code"
        kind="otp"
        label={t('auth.fields.code')}
        onSubmitEditing={submit}
      />
      <UniversityErrorText error={verify.error} />
      <Button
        fullWidth
        label={t('university.code.submit')}
        loading={verify.isPending}
        onPress={submit}
      />
      <Button
        variant="text"
        label={t('university.code.resend')}
        loading={resend.isPending}
        onPress={() =>
          resend.mutate(studentEmail, {
            onSuccess: () => {
              verify.reset();
              reset({ code: '' });
            },
          })
        }
      />
      {resend.isSuccess ? <Text variant="secondary">{t('university.code.resent')}</Text> : null}
      <UniversityErrorText error={resend.error} />
      <Button variant="text" label={t('university.studentEmail.skip')} onPress={onSkip} />
    </AuthLayout>
  );
}
