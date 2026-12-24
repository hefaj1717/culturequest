/**
 * Supabase requests give up after this long. Without it, a phone that can reach Wi-Fi but not
 * the server (wrong IP in `.env`, laptop asleep, captive network) waits for the OS, which on
 * iOS can take minutes, and the app looks frozen. supabase-js reports the abort as a network
 * error, so screens show their normal "Brak połączenia" / "Spróbuj ponownie".
 */
export const REQUEST_TIMEOUT_MS = 20_000;

export class RequestTimeoutError extends Error {
  constructor() {
    super('Request timed out');
    this.name = 'AbortError';
  }
}

type Fetch = typeof fetch;

/** Wraps `fetch` so every request is aborted after `timeoutMs`; a caller's own signal still works. */
export function withTimeout(baseFetch: Fetch, timeoutMs: number = REQUEST_TIMEOUT_MS): Fetch {
  return (input, init) => {
    const controller = new AbortController();
    const outer = init?.signal;
    const onOuterAbort = () => controller.abort();
    if (outer) {
      if (outer.aborted) controller.abort();
      else outer.addEventListener('abort', onOuterAbort);
    }
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return baseFetch(input, { ...init, signal: controller.signal })
      .catch((error: unknown) => {
        if (controller.signal.aborted && !outer?.aborted) throw new RequestTimeoutError();
        throw error;
      })
      .finally(() => {
        clearTimeout(timer);
        outer?.removeEventListener('abort', onOuterAbort);
      });
  };
}
