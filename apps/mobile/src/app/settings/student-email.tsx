import { router } from 'expo-router';

import { StudentEmailScreen } from '@/features/university/StudentEmailScreen';

export default function SettingsStudentEmailRoute() {
  return (
    <StudentEmailScreen
      onCodeSent={(studentEmail) =>
        router.replace({
          pathname: '/settings/student-email-code',
          params: { email: studentEmail },
        })
      }
      onSkip={() => router.back()}
    />
  );
}
