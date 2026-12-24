import { router, useLocalSearchParams } from 'expo-router';

import { StudentEmailCodeScreen } from '@/features/university/StudentEmailCodeScreen';

export default function SettingsStudentEmailCodeRoute() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return (
    <StudentEmailCodeScreen
      studentEmail={email ?? ''}
      onDone={() => router.back()}
      onSkip={() => router.back()}
    />
  );
}
