import { router } from 'expo-router';

import { UniversityPickerScreen } from '@/features/university/UniversityPickerScreen';

export default function SettingsUniversityRoute() {
  return (
    <UniversityPickerScreen
      onDone={(status) =>
        status === 'pending' ? router.replace('/settings/student-email') : router.back()
      }
    />
  );
}
