import AsyncStorage from '@react-native-async-storage/async-storage';
import { persistQueryClientSave } from '@tanstack/react-query-persist-client';

import { CACHE_SHAPE_VERSION, clearUserData, persistOptions, queryClient } from './queryClient';

async function persistedQueryKeys(): Promise<string[]> {
  await persistQueryClientSave({ queryClient, ...persistOptions });
  // The async storage persister throttles writes; flush pending timers.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const raw = await AsyncStorage.getItem('cq.query-cache.v1');
  if (!raw) return [];
  const parsed = JSON.parse(raw) as { clientState: { queries: { queryHash: string }[] } };
  return parsed.clientState.queries.map((q) => q.queryHash);
}

describe('query cache persistence', () => {
  it('drops a cache saved before the camelCase domain types', () => {
    expect(CACHE_SHAPE_VERSION).toBeGreaterThanOrEqual(2);
    expect(persistOptions.buster).toMatch(new RegExp(`\\+${CACHE_SHAPE_VERSION}$`));
  });

  afterEach(async () => {
    await clearUserData();
  });

  it('writes only allow-listed queries to disk', async () => {
    queryClient.setQueryData(['events', 'today'], [{ id: '1' }]);
    queryClient.setQueryData(['rewards', 'claimCode'], { code: '123456' });
    queryClient.setQueryData(['events', '1', 'checkIn'], { ok: true });

    const keys = await persistedQueryKeys();

    expect(keys).toEqual([JSON.stringify(['events', 'today'])]);
  });

  it('clearUserData empties memory and disk', async () => {
    queryClient.setQueryData(['profile'], { xp: 120 });
    await persistedQueryKeys();

    await clearUserData();

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(await AsyncStorage.getItem('cq.query-cache.v1')).toBeNull();
  });
});
