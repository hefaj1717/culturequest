import { router, useLocalSearchParams } from 'expo-router';

import { StudentEmailCodeScreen } from '@/features/university/StudentEmailCodeScreen';

export default function StudentEmailCodeRoute() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return (
    <StudentEmailCodeScreen
      studentEmail={email ?? ''}
      onDone={() => router.push('/onboarding/location')}
      onSkip={() => router.push('/onboarding/location')}
    />
  );
}
