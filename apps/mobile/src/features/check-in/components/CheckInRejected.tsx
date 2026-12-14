import { useTranslation } from 'react-i18next';

import { formatNumber, formatTime } from '@/lib/format';
import { Text } from '@/ui';

import { rejectionCopy } from '../logic';
import type { CheckInRejection, CheckInTarget } from '../types';
import { CheckInStep } from './CheckInStep';

export interface CheckInRejectedProps {
  rejection: CheckInRejection;
  sentAccuracyM: number | null;
  targetKind: CheckInTarget['kind'];
  onScanAgain: () => void;
  onClose: () => void;
}

/** Why the check-in did not happen, said plainly, with the one next step that helps. */
export function CheckInRejected({
  rejection,
  sentAccuracyM,
  targetKind,
  onScanAgain,
  onClose,
}: CheckInRejectedProps) {
  const { t, i18n } = useTranslation();
  const copy = rejectionCopy(rejection, sentAccuracyM, targetKind);
  const lead = t(copy.key, {
    distance: formatNumber(rejection.distanceM ?? 0, i18n.language),
    accuracy: formatNumber(Math.round(rejection.accuracyM ?? sentAccuracyM ?? 0), i18n.language),
    time: rejection.opensAt ? formatTime(new Date(rejection.opensAt), i18n.language) : '',
  });

  return (
    <CheckInStep
      title={t('checkIn.errors.title')}
      lead={lead}
      action={
        copy.canScanAgain ? { label: t('checkIn.scanAgain'), onPress: onScanAgain } : undefined
      }
      secondary={{ label: t('common.close'), onPress: onClose }}
    >
      {copy.accuracyNote && sentAccuracyM !== null ? (
        <Text variant="secondary">
          {t('checkIn.errors.accuracyNote', {
            accuracy: formatNumber(Math.round(sentAccuracyM), i18n.language),
          })}
        </Text>
      ) : null}
    </CheckInStep>
  );
}
