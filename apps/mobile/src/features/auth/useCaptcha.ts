import { useCallback, useState } from 'react';

import { turnstileSiteKey } from './config';

/**
 * Token state for one form. `ready` is false until Turnstile has produced a token (true right
 * away when captcha is not configured). Call `consumed()` after each request that sent it:
 * tokens are single-use, so the widget restarts for a new one.
 */
export function useCaptcha() {
  const [token, setToken] = useState<string | undefined>(undefined);
  const [resetKey, setResetKey] = useState(0);
  const required = turnstileSiteKey() !== null;

  const consumed = useCallback(() => {
    setToken(undefined);
    setResetKey((value) => value + 1);
  }, []);

  return {
    token,
    resetKey,
    onToken: setToken,
    ready: !required || token !== undefined,
    consumed,
  };
}
