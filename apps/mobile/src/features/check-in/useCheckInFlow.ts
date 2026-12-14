import { onlineManager } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { toCheckInRejection, useCheckIn } from './hooks';
import {
  getLocationAccess,
  locationServicesEnabled,
  requestLocationAccess,
  watchLocation,
} from './location';
import { FixCollector, type LocationAccess } from './locationLogic';
import type { CheckInRejection, CheckInSuccess, CheckInTarget, ScannedCode } from './types';

/** Why location is not usable yet: a permission state, or location services switched off. */
export type LocationBlocker = Exclude<LocationAccess, 'granted'> | 'off';

export type CheckInPhase =
  | { name: 'checking' }
  | { name: 'location'; blocker: LocationBlocker }
  | { name: 'scanning' }
  | { name: 'locating' }
  | { name: 'submitting' }
  | { name: 'success'; result: CheckInSuccess; at: string }
  | {
      name: 'rejected';
      rejection: CheckInRejection;
      /** What the phone sent; "Za daleko" mentions it when it was poor. */
      sentAccuracyM: number | null;
      /** What the scanned code was for: "already checked in" reads differently for each. */
      targetKind: CheckInTarget['kind'];
    };

/** The phase that follows from the location state: a step to fix, or the scanner. */
async function readLocationPhase(): Promise<CheckInPhase> {
  if (!(await locationServicesEnabled())) return { name: 'location', blocker: 'off' };
  const access = await getLocationAccess();
  return access === 'granted' ? { name: 'scanning' } : { name: 'location', blocker: access };
}

function noLocation(targetKind: CheckInTarget['kind']): CheckInPhase {
  return {
    name: 'rejected',
    rejection: {
      code: 'noLocation',
      reason: 'no_location',
      distanceM: null,
      accuracyM: null,
      opensAt: null,
    },
    sentAccuracyM: null,
    targetKind,
  };
}

/**
 * The check-in from opening the scanner to the answer:
 * location (explain → system prompt → settings) → scanning, with GPS readings collected in the
 * background → the scanned code waits briefly for a good reading → Postgres decides.
 */
export function useCheckInFlow() {
  const [phase, setPhase] = useState<CheckInPhase>({ name: 'checking' });
  const [collector] = useState(() => new FixCollector());
  const checkIn = useCheckIn();
  const { mutateAsync } = checkIn;
  const locationReady = !['checking', 'location'].includes(phase.name);

  const evaluate = useCallback(() => readLocationPhase().then(setPhase), []);

  useEffect(() => {
    let live = true;
    void readLocationPhase().then((next) => {
      if (live) setPhase(next);
    });
    return () => {
      live = false;
    };
  }, []);

  // Back from the phone's settings: look again.
  const waitingForSettings = phase.name === 'location';
  useEffect(() => {
    if (!waitingForSettings) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void evaluate();
    });
    return () => subscription.remove();
  }, [waitingForSettings, evaluate]);

  // GPS runs from the moment location is allowed until the screen closes.
  useEffect(() => {
    if (!locationReady) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void watchLocation((fix) => collector.add(fix)).then((unsubscribe) => {
      if (cancelled) unsubscribe();
      else stop = unsubscribe;
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [locationReady, collector]);

  /** The main button of the location step: the system prompt when allowed, else settings. */
  const allowLocation = useCallback(async () => {
    if (phase.name !== 'location') return;
    if (phase.blocker === 'undetermined' || phase.blocker === 'denied') {
      await requestLocationAccess();
      await evaluate();
    } else {
      await Linking.openSettings();
    }
  }, [phase, evaluate]);

  // The camera reports the same code several times a second, faster than React re-renders the
  // scanner as inactive. Without this synchronous lock one scan sent two check-ins: the first
  // succeeded and the second ("already checked in") replaced it on screen.
  const busy = useRef(false);

  const onCodeScanned = useCallback(
    async (code: ScannedCode) => {
      if (busy.current || phase.name !== 'scanning') return;
      busy.current = true;
      setPhase({ name: 'locating' });
      const fix = await collector.waitForFix();
      if (!fix) {
        setPhase(noLocation(code.target.kind));
        return;
      }
      setPhase({ name: 'submitting' });
      const location = { latitude: fix.latitude, longitude: fix.longitude, accuracy: fix.accuracy };
      try {
        const result = await mutateAsync({ code, location });
        setPhase({ name: 'success', result, at: new Date().toISOString() });
      } catch (error) {
        setPhase({
          name: 'rejected',
          rejection: toCheckInRejection(error, onlineManager.isOnline()),
          sentAccuracyM: fix.accuracy,
          targetKind: code.target.kind,
        });
      }
    },
    [phase.name, collector, mutateAsync],
  );

  const scanAgain = useCallback(() => {
    busy.current = false;
    setPhase({ name: 'scanning' });
  }, []);

  return { phase, allowLocation, onCodeScanned, scanAgain };
}
