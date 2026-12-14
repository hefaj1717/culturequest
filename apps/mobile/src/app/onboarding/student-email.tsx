import { router } from 'expo-router';

import { StudentEmailScreen } from '@/features/university/StudentEmailScreen';

export default function StudentEmailRoute() {
  return (
    <StudentEmailScreen
      onCodeSent={(studentEmail) =>
        router.push({ pathname: '/onboarding/student-email-code', params: { email: studentEmail } })
      }
      onSkip={() => router.push('/onboarding/location')}
    />
  );
}
