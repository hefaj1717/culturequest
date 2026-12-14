import { onlineManager, useMutation, useQueryClient } from '@tanstack/react-query';

import { eventKeys } from '../events/hooks';
import { passportKeys, visitKeys } from '../passport/hooks';
import { profileKeys } from '../profile/hooks';
import { questKeys } from '../quests/hooks';
import { CheckInRejectedError, submitCheckIn } from './api';
import { recordCheckInAttempt } from './devLog';
import type { CheckInRejection, CheckInRequest } from './types';

/** Network failures from fetch on React Native and in browsers. */
const NETWORK_ERROR = /network request failed|failed to fetch|network error/i;

/** Every failure as a rejection the screens can explain, including "no connection". */
export function toCheckInRejection(error: unknown, online: boolean): CheckInRejection {
  if (error instanceof CheckInRejectedError) return error.rejection;
  const message = error instanceof Error ? error.message : String(error);
  const offline = !online || NETWORK_ERROR.test(message);
  return {
    code: offline ? 'offline' : 'generic',
    reason: offline ? 'network' : 'unexpected',
    distanceM: null,
    accuracyM: null,
    opensAt: null,
  };
}

/**
 * The check-in itself. No optimistic update: XP and stamps exist only once Postgres says so.
 * On success everything that shows XP, stamps or check-in state is refetched. Mutations are
 * never persisted (`shouldDehydrateMutation` in lib/queryClient.ts).
 */
export function useCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CheckInRequest) => submitCheckIn(request),
    onSuccess: (result, request) => {
      recordCheckInAttempt({
        at: new Date().toISOString(),
        target: result.target,
        result: 'ok',
        distanceM: result.distanceM,
        accuracyM: request.location.accuracy,
      });
      for (const queryKey of [
        profileKeys.all,
        passportKeys.all,
        visitKeys.all,
        questKeys.all,
        eventKeys.details(),
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
    onError: (error, request) => {
      const rejection = toCheckInRejection(error, onlineManager.isOnline());
      recordCheckInAttempt({
        at: new Date().toISOString(),
        target: request.code.target,
        result: rejection.reason,
        distanceM: rejection.distanceM,
        accuracyM: request.location.accuracy,
      });
    },
  });
}
