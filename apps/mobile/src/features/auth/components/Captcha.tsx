import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
// The package root types WebView as a class whose props collapse to `never` under TS 6;
// lib/WebView is the same component typed as a function component. Default import only:
// on iOS/Android Metro picks WebView.ios.js / WebView.android.js, which have no named export.
import WebView from 'react-native-webview/lib/WebView';
import type { WebViewMessageEvent } from 'react-native-webview/lib/WebViewTypes';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import { buildCaptchaHtml, parseCaptchaMessage } from '../captchaHtml';
import { CAPTCHA_ORIGIN, turnstileSiteKey } from '../config';

export interface CaptchaProps {
  /** Changing it restarts the widget (tokens are single-use). From `useCaptcha`. */
  resetKey: number;
  /** `undefined` while there is no valid token. */
  onToken: (token: string | undefined) => void;
}

/** Cloudflare Turnstile. Renders nothing when no site key is configured (release without key). */
export function Captcha({ resetKey, onToken }: CaptchaProps) {
  const { t, i18n } = useTranslation();
  const { sizes, scheme } = useTheme();
  // A new key remounts the widget: a fresh challenge and a fresh token.
  const [retries, setRetries] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [failed, setFailed] = useState(false);
  const siteKey = turnstileSiteKey();

  const html = useMemo(
    () => (siteKey ? buildCaptchaHtml({ siteKey, language: i18n.language, theme: scheme }) : null),
    [siteKey, i18n.language, scheme],
  );

  const retry = () => {
    onToken(undefined);
    setFailed(false);
    setInteractive(false);
    setRetries((value) => value + 1);
  };

  if (!html) return null;

  return (
    <View>
      <View style={{ height: interactive ? sizes.captchaHeight : 0 }}>
        <WebView
          key={`${resetKey}-${retries}`}
          source={{ html, baseUrl: CAPTCHA_ORIGIN }}
          originWhitelist={['*']}
          javaScriptEnabled
          scrollEnabled={false}
          style={{ backgroundColor: 'transparent' }}
          accessibilityLabel={t('auth.captchaLabel')}
          onMessage={(event: WebViewMessageEvent) => {
            const message = parseCaptchaMessage(event.nativeEvent.data);
            if (!message) return;
            if (message.type === 'token') onToken(message.token);
            if (message.type === 'expired') onToken(undefined);
            if (message.type === 'error') {
              onToken(undefined);
              setFailed(true);
            }
            if (message.type === 'interactive') setInteractive(message.visible);
          }}
          onError={() => setFailed(true)}
        />
      </View>
      {failed ? (
        <View>
          <Text variant="secondary" color="danger">
            {t('auth.captchaFailed')}
          </Text>
          <Button variant="text" label={t('common.retry')} onPress={retry} />
        </View>
      ) : null}
    </View>
  );
}
