import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

import { fetchEventDetails, fetchEventsPage, setGoing } from './api';
import { findInPages, goingPatch, patchEventDetails, patchEventList, patchEventMap } from './cache';
import type {
  EventCursor,
  EventDetails,
  EventListItem,
  EventPage,
  EventSearchParams,
} from './types';

export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (params: EventSearchParams) => [...eventKeys.lists(), params] as const,
  maps: () => [...eventKeys.all, 'map'] as const,
  map: (params: EventSearchParams) => [...eventKeys.maps(), params] as const,
  // Own root, deliberately not on PERSISTED_QUERY_ROOTS: details carry the user's check-in state.
  details: () => ['eventDetails'] as const,
  detail: (eventId: string) => [...eventKeys.details(), eventId] as const,
};

/** Paged list for Odkrywaj and Główna. Keeps the old rows on screen while a new search loads. */
export function useEventList(params: EventSearchParams) {
  return useInfiniteQuery({
    queryKey: eventKeys.list(params),
    queryFn: ({ pageParam }) => fetchEventsPage(params, pageParam),
    initialPageParam: null as EventCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData,
  });
}

export function flattenPages(data: InfiniteData<EventPage> | undefined): EventListItem[] {
  return data?.pages.flatMap((page) => page.items) ?? [];
}

/** One big page for the map; fetched only while the map is shown. */
export function useEventMap(params: EventSearchParams, enabled: boolean) {
  return useQuery({
    queryKey: eventKeys.map(params),
    queryFn: () => fetchEventsPage(params, null),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Rows already on screen in a list or on the map, for an instant details screen. */
function cachedListItem(queryClient: QueryClient, eventId: string): EventListItem | undefined {
  const lists = queryClient
    .getQueriesData<InfiniteData<EventPage>>({ queryKey: eventKeys.lists() })
    .flatMap(([, data]) => data?.pages ?? []);
  const maps = queryClient
    .getQueriesData<EventPage>({ queryKey: eventKeys.maps() })
    .map(([, data]) => data);
  return findInPages([...lists, ...maps], eventId);
}

/**
 * Details start from the list row (title, photo, time) and fill in the description and
 * check-in state when the request returns.
 */
export function useEventDetails(eventId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: eventKeys.detail(eventId),
    queryFn: () => fetchEventDetails(eventId),
    placeholderData: (): EventDetails | undefined => {
      const item = cachedListItem(queryClient, eventId);
      return item && { ...item, description: null, hasCheckedIn: false };
    },
  });
}

/** Called on touch, so the request is under way while the screen animates in. */
export function prefetchEventDetails(queryClient: QueryClient, eventId: string): void {
  void queryClient.prefetchQuery({
    queryKey: eventKeys.detail(eventId),
    queryFn: () => fetchEventDetails(eventId),
  });
}

interface SetGoingVariables {
  event: Pick<EventListItem, 'id' | 'goingCount'>;
  going: boolean;
}

type Snapshot = [readonly unknown[], unknown][];

/**
 * "Wybieram się": flips at once in every list, the map and details; on error everything goes
 * back and the mutation's `error` lets the screen say so.
 */
export function useSetGoing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ event, going }: SetGoingVariables) => setGoing(event.id, going),
    onMutate: async ({ event, going }): Promise<{ snapshot: Snapshot }> => {
      await queryClient.cancelQueries({ queryKey: eventKeys.all });
      await queryClient.cancelQueries({ queryKey: eventKeys.detail(event.id) });
      const snapshot: Snapshot = [
        ...queryClient.getQueriesData({ queryKey: eventKeys.all }),
        ...queryClient.getQueriesData({ queryKey: eventKeys.detail(event.id) }),
      ];
      const patch = goingPatch(event, going);
      queryClient.setQueriesData<InfiniteData<EventPage>>({ queryKey: eventKeys.lists() }, (data) =>
        patchEventList(data, event.id, patch),
      );
      queryClient.setQueriesData<EventPage>({ queryKey: eventKeys.maps() }, (data) =>
        patchEventMap(data, event.id, patch),
      );
      queryClient.setQueryData<EventDetails>(eventKeys.detail(event.id), (data) =>
        patchEventDetails(data, event.id, patch),
      );
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) queryClient.setQueryData(key, data);
    },
    onSettled: (_data, _error, { event }) => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      void queryClient.invalidateQueries({ queryKey: eventKeys.detail(event.id) });
    },
  });
}
