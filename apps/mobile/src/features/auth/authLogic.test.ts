import { RequestTimeoutError } from '@/lib/fetchWithTimeout';
import { buildCaptchaHtml, parseCaptchaMessage } from './captchaHtml';
import { TURNSTILE_TEST_SITE_KEY, turnstileSiteKey, visibleSocialProviders } from './config';
import { AuthFlowError, toAuthFlowError } from './errors';
import { SupabaseNotConfiguredError } from '@/lib/supabase';

describe('visibleSocialProviders', () => {
  it('shows nothing while the flags are off', () => {
    expect(visibleSocialProviders({ apple: false, google: false }, 'ios')).toEqual({
      apple: false,
      google: false,
    });
  });

  it('never shows Google on iOS without Apple (App Store rule 4.8)', () => {
    expect(visibleSocialProviders({ apple: false, google: true }, 'ios').google).toBe(false);
    expect(visibleSocialProviders({ apple: true, google: true }, 'ios')).toEqual({
      apple: true,
      google: true,
    });
  });

  it('shows Google alone on Android; Apple is iOS-only', () => {
    expect(visibleSocialProviders({ apple: true, google: true }, 'android')).toEqual({
      apple: false,
      google: true,
    });
  });
});

describe('turnstileSiteKey', () => {
  const original = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  afterEach(() => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = original;
  });

  it('uses the configured key', () => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = '0xREAL';
    expect(turnstileSiteKey()).toBe('0xREAL');
  });

  it('falls back to the always-passing test key in development', () => {
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = '';
    expect(turnstileSiteKey()).toBe(TURNSTILE_TEST_SITE_KEY);
  });
});

describe('toAuthFlowError', () => {
  it.each([
    ['invalid_credentials', 'invalidCredentials'],
    ['email_not_confirmed', 'emailNotConfirmed'],
    ['user_already_exists', 'userExists'],
    ['weak_password', 'weakPassword'],
    ['captcha_failed', 'captcha'],
    ['over_email_send_rate_limit', 'rateLimited'],
    ['otp_expired', 'codeInvalid'],
  ])('maps %s to %s', (code, key) => {
    expect(toAuthFlowError({ code, status: 400 }).key).toBe(key);
  });

  it('recognises network failures', () => {
    expect(toAuthFlowError({ name: 'AuthRetryableFetchError', status: 0 }).key).toBe('network');
    expect(toAuthFlowError(new TypeError('Network request failed')).key).toBe('network');
    // The request timeout (lib/fetchWithTimeout.ts): signing in against a silent server.
    expect(toAuthFlowError(new RequestTimeoutError()).key).toBe('network');
  });

  it('explains a missing Supabase configuration', () => {
    expect(toAuthFlowError(new SupabaseNotConfiguredError()).key).toBe('notConfigured');
  });

  it('keeps AuthFlowError and falls back to generic', () => {
    const error = new AuthFlowError('userExists');
    expect(toAuthFlowError(error)).toBe(error);
    expect(toAuthFlowError({ code: 'something_new' }).key).toBe('generic');
    expect(toAuthFlowError('boom').key).toBe('generic');
  });
});

describe('captcha page', () => {
  it('embeds escaped settings', () => {
    const html = buildCaptchaHtml({ siteKey: 'k"</script>', language: 'pl', theme: 'dark' });
    expect(html).toContain('"siteKey":"k\\"\\u003c/script>"');
    expect(html.match(/<\/script>/g)).toHaveLength(2);
    expect(html).toContain("appearance: 'interaction-only'");
  });

  it('parses only known messages', () => {
    expect(parseCaptchaMessage('{"type":"token","token":"abc"}')).toEqual({
      type: 'token',
      token: 'abc',
    });
    expect(parseCaptchaMessage('{"type":"interactive","visible":true}')).toEqual({
      type: 'interactive',
      visible: true,
    });
    expect(parseCaptchaMessage('{"type":"expired"}')).toEqual({ type: 'expired' });
    expect(parseCaptchaMessage('{"type":"token","token":""}')).toBeNull();
    expect(parseCaptchaMessage('{"type":"other"}')).toBeNull();
    expect(parseCaptchaMessage('not json')).toBeNull();
  });
});
