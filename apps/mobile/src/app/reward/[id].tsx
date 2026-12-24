import { useLocalSearchParams } from 'expo-router';

import { RewardDetailsScreen } from '@/features/rewards/RewardDetailsScreen';

export default function RewardRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RewardDetailsScreen rewardId={id} />;
}
