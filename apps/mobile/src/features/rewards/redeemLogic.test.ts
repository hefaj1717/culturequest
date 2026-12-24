import {
  formatCountdown,
  isFinal,
  isNetworkFailure,
  redeemErrorKey,
  redeemView,
  secondsLeft,
  serverOffsetMs,
  spokenCode,
} from './redeemLogic';

describe('countdown on the server clock', () => {
  it('ignores a phone clock that is off', () => {
    // The phone is 2 minutes behind the server.
    const phoneNow = new Date('2026-12-24T11:58:00Z').getTime();
    const offset = serverOffsetMs('2026-12-24T12:00:00Z', phoneNow);
    expect(secondsLeft('2026-12-24T12:05:00Z', offset, phoneNow)).toBe(300);
    expect(secondsLeft('2026-12-24T12:05:00Z', offset, phoneNow + 299_500)).toBe(1);
    expect(secondsLeft('2026-12-24T12:05:00Z', offset, phoneNow + 300_000)).toBe(0);
    expect(secondsLeft('2026-12-24T12:05:00Z', offset, phoneNow + 900_000)).toBe(0);
  });

  it('formats minutes and seconds', () => {
    expect(formatCountdown(300)).toBe('5:00');
    expect(formatCountdown(299)).toBe('4:59');
    expect(formatCountdown(7)).toBe('0:07');
    expect(formatCountdown(-3)).toBe('0:00');
  });
});

describe('code screen view', () => {
  it('trusts the server status, and checks again at zero before "expired"', () => {
    expect(redeemView('pending', 120)).toBe('active');
    expect(redeemView('pending', 0)).toBe('checking');
    expect(redeemView('confirmed', 0)).toBe('confirmed');
    expect(redeemView('confirmed', 200)).toBe('confirmed');
    expect(redeemView('expired', 10)).toBe('expired');
    expect(redeemView('cancelled', 10)).toBe('cancelled');
  });

  it('stops at a final state', () => {
    expect(isFinal('active')).toBe(false);
    expect(isFinal('checking')).toBe(false);
    expect(isFinal('confirmed')).toBe(true);
    expect(isFinal('expired')).toBe(true);
  });

  it('spells the code for screen readers', () => {
    expect(spokenCode('048213')).toBe('0 4 8 2 1 3');
  });
});

describe('start errors', () => {
  it.each([
    ['not_authenticated', 'notAuthenticated'],
    ['not_allowed', 'notAllowed'],
    ['rate_limited', 'rateLimited'],
    ['reward_unavailable', 'unavailable'],
    ['reward_not_available_now', 'notNow'],
    ['cooldown', 'cooldown'],
    ['out_of_stock', 'outOfStock'],
    ['insufficient_tokens', 'insufficientTokens'],
    ['try_again', 'tryAgain'],
    ['network', 'offline'],
    ['something_new', 'generic'],
  ])('%s → %s', (reason, key) => {
    expect(redeemErrorKey(reason)).toBe(key);
  });

  it('recognises requests that never reached the server', () => {
    expect(isNetworkFailure(new TypeError('Network request failed'))).toBe(true);
    expect(isNetworkFailure({ message: 'AbortError: Request timed out' })).toBe(true);
    expect(isNetworkFailure({ name: 'AbortError' })).toBe(true);
    expect(isNetworkFailure({ message: 'permission denied', code: '42501' })).toBe(false);
  });
});
