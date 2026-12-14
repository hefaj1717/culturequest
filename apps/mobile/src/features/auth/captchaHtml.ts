/**
 * Page for the Turnstile WebView. "interaction-only": usually solves itself without showing
 * anything; it posts `interactive` when it needs a tap, so the WebView can grow to show the box.
 */

export type CaptchaMessage =
  | { type: 'token'; token: string }
  | { type: 'expired' }
  | { type: 'error' }
  | { type: 'interactive'; visible: boolean };

export function buildCaptchaHtml(options: {
  siteKey: string;
  language: string;
  theme: 'light' | 'dark';
}): string {
  // JSON.stringify quotes the values; escaping "<" keeps "</script>" from closing the tag.
  const config = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>html, body { margin: 0; background: transparent; }</style>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=cqOnLoad&render=explicit" async defer></script>
</head><body><div id="cq-captcha"></div><script>
var cq = ${config};
function cqPost(message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
function cqOnLoad() {
  window.cqWidget = turnstile.render('#cq-captcha', {
    sitekey: cq.siteKey, language: cq.language, theme: cq.theme, appearance: 'interaction-only',
    callback: function (token) { cqPost({ type: 'token', token: token }); },
    'expired-callback': function () { cqPost({ type: 'expired' }); },
    'error-callback': function () { cqPost({ type: 'error' }); },
    'before-interactive-callback': function () { cqPost({ type: 'interactive', visible: true }); },
    'after-interactive-callback': function () { cqPost({ type: 'interactive', visible: false }); }
  });
}
</script></body></html>`;
}

export function parseCaptchaMessage(data: string): CaptchaMessage | null {
  try {
    const message = JSON.parse(data) as Partial<CaptchaMessage> & Record<string, unknown>;
    switch (message.type) {
      case 'token':
        return typeof message.token === 'string' && message.token.length > 0
          ? { type: 'token', token: message.token }
          : null;
      case 'expired':
      case 'error':
        return { type: message.type };
      case 'interactive':
        return { type: 'interactive', visible: message.visible === true };
      default:
        return null;
    }
  } catch {
    return null;
  }
}
