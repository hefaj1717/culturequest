import { useLocalSearchParams } from 'expo-router';

import { UniversityScreen } from '@/features/leaderboard/UniversityScreen';

export default function UniversityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <UniversityScreen universityId={id} />;
}
