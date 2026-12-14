import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback } from 'react';

import { prefetchEventDetails } from './hooks';
import type { EventListItem } from './types';

/** Opens event details; the request starts on touch, while the screen slides in. */
export function useOpenEvent(): (event: Pick<EventListItem, 'id'>) => void {
  const queryClient = useQueryClient();
  return useCallback(
    (event) => {
      prefetchEventDetails(queryClient, event.id);
      router.push({ pathname: '/event/[id]', params: { id: event.id } });
    },
    [queryClient],
  );
}
