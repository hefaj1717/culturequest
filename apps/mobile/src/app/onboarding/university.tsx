import { router } from 'expo-router';

import { UniversityPickerScreen } from '@/features/university/UniversityPickerScreen';

export default function UniversityRoute() {
  return (
    <UniversityPickerScreen
      onDone={(status) =>
        router.push(status === 'pending' ? '/onboarding/student-email' : '/onboarding/location')
      }
    />
  );
}
