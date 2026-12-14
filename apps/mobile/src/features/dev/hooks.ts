import { useQuery } from '@tanstack/react-query';

import type { CheckInTarget } from '../check-in/types';
import { fetchQrAccess, fetchQrPayload, fetchQrTargets } from './api';
import type { QrAccess, QrPayload } from './types';

// Own root, deliberately not on PERSISTED_QUERY_ROOTS: QR payloads and roles stay in memory.
export const devQrKeys = {
  all: ['devQr'] as const,
  access: () => [...devQrKeys.all, 'access'] as const,
  targets: () => [...devQrKeys.all, 'targets'] as const,
  payload: (target: CheckInTarget) =>
    [...devQrKeys.all, 'payload', target.kind, target.id] as const,
};

/** A little after the window turns, so the server is surely in the new one. */
const REFRESH_SLACK_MS = 300;

export function msUntilRefresh(payload: QrPayload | undefined, now: number): number {
  if (!payload) return 1000;
  return Math.max(REFRESH_SLACK_MS, new Date(payload.refreshAt).getTime() - now + REFRESH_SLACK_MS);
}

export function useQrAccess() {
  return useQuery({ queryKey: devQrKeys.access(), queryFn: fetchQrAccess });
}

export function useQrTargets(access: QrAccess | undefined) {
  return useQuery({
    queryKey: [...devQrKeys.targets(), access],
    queryFn: () => (access ? fetchQrTargets(access, new Date()) : Promise.resolve([])),
    enabled: access !== undefined,
  });
}

/** Refetches when the 30-second window turns. */
export function useQrPayload(target: CheckInTarget | null) {
  return useQuery({
    queryKey: target ? devQrKeys.payload(target) : devQrKeys.all,
    queryFn: () => (target ? fetchQrPayload(target) : Promise.reject(new Error('no target'))),
    enabled: target !== null,
    gcTime: 0,
    refetchInterval: (query) => msUntilRefresh(query.state.data, Date.now()),
    refetchIntervalInBackground: false,
  });
}
