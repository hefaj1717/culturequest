import { useEffect, useRef } from 'react';

type Props = { onMessage?: (event: { nativeEvent: { data: string } }) => void };

/**
 * Turnstile stand-in: solves the challenge once, when it mounts.
 * Default export only, like lib/WebView.ios.js and .android.js, so a named import fails here too.
 */
export default function WebView({ onMessage }: Props) {
  const handler = useRef(onMessage);
  useEffect(() => {
    handler.current?.({
      nativeEvent: { data: JSON.stringify({ type: 'token', token: 'captcha-token' }) },
    });
  }, []);
  return null;
}
