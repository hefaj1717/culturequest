// TEMPORARY (debug/signout-compiler): traces the sign-out → (auth) transition in Metro.
// Remove this file and every `trace(` call once the cause is found.

const start = Date.now();

/** One line per event, `[CQ +ms] tag {...}`, so Metro output can be filtered by "[CQ". */
export function trace(tag: string, data?: Record<string, unknown>): void {
  if (!__DEV__) return;
  console.log(`[CQ +${Date.now() - start}ms] ${tag}`, data ? JSON.stringify(data) : '');
}
