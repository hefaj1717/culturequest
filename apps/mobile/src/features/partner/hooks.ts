import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

import { confirmCode, fetchIsPartner } from './api';
import type { ConfirmResult } from './types';

// Own root, not on PERSISTED_QUERY_ROOTS: roles stay in memory and are cleared on sign-out.
export const partnerKeys = {
  all: ['partner'] as const,
  isPartner: () => [...partnerKeys.all, 'isPartner'] as const,
};

export function useIsPartner() {
  return useQuery({ queryKey: partnerKeys.isPartner(), queryFn: fetchIsPartner });
}

/**
 * One confirmation at a time: a second "Potwierdź" (or Enter) while the first is on its way is
 * ignored. Runs offline too, so the barista hears "brak internetu" at once.
 */
export function useConfirmCode() {
  const inFlight = useRef(false);
  const mutation = useMutation<ConfirmResult, Error, string>({
    networkMode: 'always',
    mutationFn: confirmCode,
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const confirm = (code: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    mutation.mutate(code);
  };
  return { ...mutation, confirm };
}
