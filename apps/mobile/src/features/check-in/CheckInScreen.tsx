import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CheckInStep } from './components/CheckInStep';
import { CheckInRejected } from './components/CheckInRejected';
import { CheckInSuccess } from './components/CheckInSuccess';
import { ScannerView } from './components/ScannerView';
import { useCheckInFlow, type LocationBlocker } from './useCheckInFlow';

interface CheckInScreenProps {
  /** The event whose details opened the scanner; the scanned code still decides. */
  openedFromEventId: string | null;
}

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

const LOCATION_COPY = {
  undetermined: { lead: 'checkIn.location.intro', action: 'checkIn.location.continue' },
  denied: { lead: 'checkIn.location.denied', action: 'checkIn.location.allow' },
  blocked: { lead: 'checkIn.location.blocked', action: 'checkIn.openSettings' },
  approximate: { lead: 'checkIn.location.approximate', action: 'checkIn.openSettings' },
  off: { lead: 'checkIn.location.off', action: 'checkIn.openSettings' },
} as const satisfies Record<LocationBlocker, { lead: string; action: string }>;

/** Modal: location → scanner → answer. See `useCheckInFlow` for the order of things. */
export function CheckInScreen({ openedFromEventId }: CheckInScreenProps) {
  const { t } = useTranslation();
  const { phase, allowLocation, onCodeScanned, scanAgain } = useCheckInFlow();

  switch (phase.name) {
    case 'checking':
      return <View accessible accessibilityLabel={t('common.loading')} />;
    case 'location': {
      const copy = LOCATION_COPY[phase.blocker];
      return (
        <CheckInStep
          title={t(
            phase.blocker === 'approximate'
              ? 'checkIn.location.approximateTitle'
              : 'checkIn.location.title',
          )}
          lead={t(copy.lead)}
          action={{
            label: t(copy.action),
            onPress: () => void allowLocation(),
          }}
          secondary={{ label: t('common.close'), onPress: close }}
        />
      );
    }
    case 'success':
      return (
        <CheckInSuccess
          result={phase.result}
          at={phase.at}
          openedFromEventId={openedFromEventId}
          onDone={close}
        />
      );
    case 'rejected':
      return (
        <CheckInRejected
          rejection={phase.rejection}
          sentAccuracyM={phase.sentAccuracyM}
          targetKind={phase.targetKind}
          onScanAgain={scanAgain}
          onClose={close}
        />
      );
    default:
      return (
        <ScannerView
          active={phase.name === 'scanning'}
          busyLabel={phase.name === 'scanning' ? null : t('checkIn.checking')}
          onCode={(code) => void onCodeScanned(code)}
          onClose={close}
        />
      );
  }
}
