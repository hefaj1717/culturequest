import { dehydrate, QueryClient } from '@tanstack/react-query';

import { isPersistableQueryKey, shouldPersistQuery } from '@/lib/queryPersistence';

import { rewardKeys } from './hooks';

const CODE = '048213';

describe('reward codes never reach the disk', () => {
  it('the code and status keys are refused by the persistence filter', () => {
    expect(isPersistableQueryKey(rewardKeys.code('r1'))).toBe(false);
    expect(isPersistableQueryKey(rewardKeys.status('h1'))).toBe(false);
    expect(isPersistableQueryKey(rewardKeys.list())).toBe(false);
    // Even if the root were ever allowed, the `redemption` segment keeps them off the disk.
    expect(isPersistableQueryKey(['profile', ...rewardKeys.code('r1').slice(1)])).toBe(false);
  });

  it('what the persister would write contains no code', () => {
    const client = new QueryClient();
    client.setQueryData(rewardKeys.code('r1'), {
      code: { code: CODE, redemptionId: 'h1' },
      receivedAtMs: 0,
    });
    client.setQueryData(['profile', 'me'], { firstName: 'Ola' });

    const written = JSON.stringify(dehydrate(client, { shouldDehydrateQuery: shouldPersistQuery }));
    expect(written).toContain('Ola');
    expect(written).not.toContain(CODE);
    client.clear();
  });
});
