import { useQuery } from '@tanstack/react-query';

import { fetchPassport, fetchVisitHistory } from './api';

export const passportKeys = {
  all: ['passport'] as const,
  stamps: () => [...passportKeys.all, 'stamps'] as const,
};

// Own root, deliberately not on PERSISTED_QUERY_ROOTS: check-in records stay in memory only.
export const visitKeys = {
  all: ['visits'] as const,
  mine: () => [...visitKeys.all, 'mine'] as const,
};

export function usePassport() {
  return useQuery({ queryKey: passportKeys.stamps(), queryFn: fetchPassport });
}

export function useVisitHistory() {
  return useQuery({ queryKey: visitKeys.mine(), queryFn: fetchVisitHistory });
}
