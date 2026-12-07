import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';
import Constants from 'expo-constants';

import { shouldPersistQuery } from './queryPersistence';

const ONE_DAY = 24 * 60 * 60 * 1000;
const QUERY_CACHE_KEY = 'cq.query-cache.v1';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      // Must be >= persister maxAge, otherwise restored entries are garbage-collected right away.
      gcTime: ONE_DAY,
      retry: 2,
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: QUERY_CACHE_KEY,
  throttleTime: 1000,
});

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister: queryPersister,
  maxAge: ONE_DAY,
  // A new app version drops the old cache instead of restoring data in an outdated shape.
  buster: Constants.expoConfig?.version ?? 'dev',
  dehydrateOptions: {
    shouldDehydrateQuery: shouldPersistQuery,
    shouldDehydrateMutation: () => false,
  },
};

/**
 * Wipes everything we keep about the signed-in user: in-memory query cache and its copy on disk.
 * Call on sign-out (stage 3 also adds the encrypted session store here).
 *
 * Safe against the throttled persister: it always writes the arguments of its latest call, and
 * `clear()` triggers a cache event, so any write still pending afterwards carries an empty cache.
 */
export async function clearUserData(): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.clear();
  await queryPersister.removeClient();
}
