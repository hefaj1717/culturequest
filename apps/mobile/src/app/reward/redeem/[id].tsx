import { useLocalSearchParams } from 'expo-router';

import { RedeemScreen } from '@/features/rewards/RedeemScreen';

export default function RedeemRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RedeemScreen rewardId={id} />;
}
