import {
  FIX_MAX_AGE_MS,
  FixCollector,
  isGoodFix,
  pickBestFix,
  toLocationAccess,
  type LocationFix,
} from './locationLogic';

function fix(accuracy: number, timestamp: number): LocationFix {
  return { latitude: 51.247, longitude: 22.5487, accuracy, timestamp };
}

describe('toLocationAccess', () => {
  it.each([
    [{ status: 'granted', canAskAgain: true }, 'granted'],
    [{ status: 'granted', canAskAgain: true, ios: { accuracy: 'full' } }, 'granted'],
    [{ status: 'granted', canAskAgain: true, android: { accuracy: 'fine' } }, 'granted'],
    [{ status: 'granted', canAskAgain: true, ios: { accuracy: 'reduced' } }, 'approximate'],
    [{ status: 'granted', canAskAgain: true, android: { accuracy: 'coarse' } }, 'approximate'],
    [{ status: 'undetermined', canAskAgain: true }, 'undetermined'],
    [{ status: 'denied', canAskAgain: true }, 'denied'],
    [{ status: 'denied', canAskAgain: false }, 'blocked'],
  ] as const)('%j → %s', (permission, access) => {
    expect(toLocationAccess(permission)).toBe(access);
  });
});

describe('pickBestFix', () => {
  const now = 100_000;

  it('takes the most accurate fresh reading', () => {
    expect(pickBestFix([fix(40, now - 1000), fix(12, now - 5000), fix(20, now)], now)).toEqual(
      fix(12, now - 5000),
    );
  });

  it('prefers the newer of two equally accurate readings', () => {
    expect(pickBestFix([fix(10, now - 2000), fix(10, now - 1000)], now)?.timestamp).toBe(
      now - 1000,
    );
  });

  it('ignores readings older than 30 s', () => {
    expect(pickBestFix([fix(5, now - FIX_MAX_AGE_MS - 1), fix(60, now)], now)?.accuracy).toBe(60);
    expect(pickBestFix([fix(5, now - FIX_MAX_AGE_MS - 1)], now)).toBeNull();
  });

  it('knows a good reading', () => {
    expect(isGoodFix(fix(25, now))).toBe(true);
    expect(isGoodFix(fix(26, now))).toBe(false);
    expect(isGoodFix(null)).toBe(false);
  });
});

describe('FixCollector', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('answers at once when a good reading is already there', async () => {
    const collector = new FixCollector(() => 1000);
    collector.add(fix(8, 1000));
    await expect(collector.waitForFix(5000)).resolves.toEqual(fix(8, 1000));
  });

  it('waits for a good reading and answers as soon as it comes', async () => {
    let now = 1000;
    const collector = new FixCollector(() => now);
    collector.add(fix(70, now));
    const answer = collector.waitForFix(8000);
    now += 2000;
    jest.advanceTimersByTime(2000);
    collector.add(fix(15, now));
    await expect(answer).resolves.toEqual(fix(15, 3000));
  });

  it('after the timeout answers with the best reading there is', async () => {
    const collector = new FixCollector(() => 1000);
    collector.add(fix(70, 1000));
    const answer = collector.waitForFix(8000);
    jest.advanceTimersByTime(8000);
    await expect(answer).resolves.toEqual(fix(70, 1000));
  });

  it('answers null when there is no reading at all', async () => {
    const collector = new FixCollector(() => 1000);
    const answer = collector.waitForFix(8000);
    jest.advanceTimersByTime(8000);
    await expect(answer).resolves.toBeNull();
  });

  it('drops stale readings as new ones arrive', () => {
    let now = 0;
    const collector = new FixCollector(() => now);
    collector.add(fix(5, 0));
    now = FIX_MAX_AGE_MS + 1;
    collector.add(fix(50, now));
    expect(collector.best()?.accuracy).toBe(50);
  });
});
