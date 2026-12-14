import { studentEmailSchema, type StudentEmailInput } from '@culturequest/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button, FormTextField } from '@/ui';

import { UniversityErrorText } from './components/UniversityErrorText';
import { useRequestStudentEmailCode } from './hooks';

export interface StudentEmailScreenProps {
  onCodeSent: (studentEmail: string) => void;
  /** "Pomiń, dodam później" – the same screen is in settings. */
  onSkip: () => void;
}

export function StudentEmailScreen({ onCodeSent, onSkip }: StudentEmailScreenProps) {
  const { t } = useTranslation();
  const request = useRequestStudentEmailCode();
  const { control, handleSubmit } = useForm<StudentEmailInput>({
    resolver: zodResolver(studentEmailSchema),
    defaultValues: { studentEmail: '' },
  });

  // handleSubmit returns a promise; buttons and keyboard want a plain callback.
  const submit = () =>
    void handleSubmit(({ studentEmail }) =>
      request.mutate(studentEmail, { onSuccess: (sentTo) => onCodeSent(sentTo) }),
    )();

  return (
    <AuthLayout title={t('university.studentEmail.title')} lead={t('university.studentEmail.lead')}>
      <FormTextField
        control={control}
        name="studentEmail"
        label={t('university.studentEmail.label')}
        hint={t('university.studentEmail.hint')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        onSubmitEditing={submit}
      />
      <UniversityErrorText error={request.error} />
      <Button
        fullWidth
        label={t('university.studentEmail.send')}
        loading={request.isPending}
        onPress={submit}
      />
      <Button variant="text" label={t('university.studentEmail.skip')} onPress={onSkip} />
    </AuthLayout>
  );
}
