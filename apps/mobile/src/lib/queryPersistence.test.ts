import { isPersistableQueryKey, PERSISTED_QUERY_ROOTS } from './queryPersistence';

describe('isPersistableQueryKey', () => {
  it.each(PERSISTED_QUERY_ROOTS.map((root) => [root]))('persists the allowed root "%s"', (root) => {
    expect(isPersistableQueryKey([root])).toBe(true);
    expect(isPersistableQueryKey([root, { id: 'abc' }])).toBe(true);
  });

  it.each([['rewards'], ['session'], ['notifications'], ['visits'], ['unknown']])(
    'does not persist "%s"',
    (root) => {
      expect(isPersistableQueryKey([root])).toBe(false);
    },
  );

  it.each([
    [['rewards', 'claimCode', '123']],
    [['profile', 'redemption']],
    [['events', 'abc', 'check-in']],
    [['passport', 'checkIns']],
    [['events', 'check_ins']],
    [['profile', 'reward-code']],
  ])('never persists claim codes or check-in data: %j', (key) => {
    expect(isPersistableQueryKey(key)).toBe(false);
  });

  it('rejects keys without a string root', () => {
    expect(isPersistableQueryKey([])).toBe(false);
    expect(isPersistableQueryKey([42])).toBe(false);
  });
});
