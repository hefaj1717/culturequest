import { RequestTimeoutError, withTimeout } from './fetchWithTimeout';

function hangingFetch(): jest.Mock {
  return jest.fn(
    (_input: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
}

describe('withTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('aborts a request that hangs and reports a timeout', async () => {
    const base = hangingFetch();
    const request = withTimeout(base as unknown as typeof fetch, 1000)('http://x');
    const assertion = expect(request).rejects.toBeInstanceOf(RequestTimeoutError);
    jest.advanceTimersByTime(1000);
    await assertion;
  });

  it('passes a quick answer through and clears its timer', async () => {
    const response = { ok: true } as Response;
    const base = jest.fn(() => Promise.resolve(response));
    await expect(withTimeout(base as unknown as typeof fetch, 1000)('http://x')).resolves.toBe(
      response,
    );
    expect(jest.getTimerCount()).toBe(0);
  });

  it("keeps the caller's own abort (not reported as a timeout)", async () => {
    const base = hangingFetch();
    const caller = new AbortController();
    const request = withTimeout(base as unknown as typeof fetch, 1000)('http://x', {
      signal: caller.signal,
    });
    caller.abort();
    await expect(request).rejects.toThrow('aborted');
  });
});
