import { useTranslation } from 'react-i18next';

import { Text } from '@/ui';

import { isLevelUp, isOtherTarget } from '../logic';
import type { CheckInSuccess } from '../types';
import { levelKey } from '../../profile/logic';
import { CheckInStep } from './CheckInStep';

export interface CheckInDoneProps {
  result: CheckInSuccess;
  openedFromEventId: string | null;
  onDone: () => void;
}

/**
 * The answer after a successful check-in. Plain for now: the stamp animation and haptics come
 * with the success screen (stage 5, step 4).
 */
export function CheckInDone({ result, openedFromEventId, onDone }: CheckInDoneProps) {
  const { t } = useTranslation();
  const place = result.eventTitle ?? result.venue.name;

  return (
    <CheckInStep
      title={t('checkIn.success.title')}
      lead={
        isOtherTarget(result, openedFromEventId)
          ? t('checkIn.success.otherTarget', { place })
          : t('checkIn.success.place', { place })
      }
      action={{ label: t('checkIn.success.done'), onPress: onDone }}
    >
      <Text variant="heading">
        {t('checkIn.success.rewards', { xp: result.xpEarned, count: result.tokensEarned })}
      </Text>
      {isLevelUp(result) ? (
        <Text variant="body">
          {t('checkIn.success.levelUp', { name: t(levelKey(result.level)) })}
        </Text>
      ) : null}
      {result.completedQuests.map((quest) => (
        <Text key={quest.id} variant="body">
          {t('checkIn.success.questDone', { title: quest.title })}
        </Text>
      ))}
    </CheckInStep>
  );
}
