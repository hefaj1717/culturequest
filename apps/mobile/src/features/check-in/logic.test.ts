import {
  checkInErrorCode,
  isLevelUp,
  isOtherTarget,
  isPoorAccuracy,
  parseQrPayload,
  rejectionCopy,
} from './logic';

const EVENT_ID = '3f2b8c1e-9a4d-4e6f-8b21-5c7d9e0a1b2c';
const SIGNATURE = '0123456789abcdef0123456789abcdef';

describe('parseQrPayload', () => {
  it('reads an event code', () => {
    const payload = `cq1.e.${EVENT_ID}.59466012.${SIGNATURE}`;
    expect(parseQrPayload(payload)).toEqual({
      target: { kind: 'event', id: EVENT_ID },
      payload,
    });
  });

  it('reads a venue code and trims whitespace around it', () => {
    const payload = `cq1.v.${EVENT_ID}.59466012.${SIGNATURE}`;
    expect(parseQrPayload(`  ${payload}\n`)).toEqual({
      target: { kind: 'venue', id: EVENT_ID },
      payload,
    });
  });

  it.each([
    ['a link', 'https://teatrnn.pl/repertuar'],
    ['an unknown version', `cq2.e.${EVENT_ID}.59466012.${SIGNATURE}`],
    ['an unknown kind', `cq1.x.${EVENT_ID}.59466012.${SIGNATURE}`],
    ['an id that is not a uuid', `cq1.e.event-csk.59466012.${SIGNATURE}`],
    ['a short signature', `cq1.e.${EVENT_ID}.59466012.0123abcd`],
    ['upper-case hex', `cq1.e.${EVENT_ID.toUpperCase()}.59466012.${SIGNATURE}`],
    ['an extra segment', `cq1.e.${EVENT_ID}.59466012.${SIGNATURE}.x`],
    ['an empty string', ''],
  ])('ignores %s', (_label, raw) => {
    expect(parseQrPayload(raw)).toBeNull();
  });
});

describe('checkInErrorCode', () => {
  it.each([
    ['not_allowed', 'notAllowed'],
    ['rate_limited', 'rateLimited'],
    ['invalid_location', 'invalidLocation'],
    ['event_unavailable', 'unavailable'],
    ['venue_unavailable', 'unavailable'],
    ['invalid_qr', 'invalidQr'],
    ['qr_expired', 'qrExpired'],
    ['event_not_started', 'notStarted'],
    ['event_finished', 'finished'],
    ['low_accuracy', 'lowAccuracy'],
    ['too_far', 'tooFar'],
    ['already_checked_in', 'alreadyCheckedIn'],
  ])('maps %s to %s', (reason, code) => {
    expect(checkInErrorCode(reason)).toBe(code);
  });

  it.each([['not_authenticated'], ['something_new'], [null], [undefined]])(
    'falls back to generic for %s',
    (reason) => {
      expect(checkInErrorCode(reason)).toBe('generic');
    },
  );
});

describe('isPoorAccuracy', () => {
  it('flags accuracy worse than 30 m', () => {
    expect(isPoorAccuracy(30)).toBe(false);
    expect(isPoorAccuracy(31)).toBe(true);
  });
});

describe('isLevelUp', () => {
  it('is true only when the level grew', () => {
    expect(isLevelUp({ level: 2, previousLevel: 1 })).toBe(true);
    expect(isLevelUp({ level: 2, previousLevel: 2 })).toBe(false);
  });
});

describe('isOtherTarget', () => {
  const event = { target: { kind: 'event' as const, id: 'a' } };

  it('is false when the scanner was not opened from an event', () => {
    expect(isOtherTarget(event, null)).toBe(false);
  });

  it('is false for the same event', () => {
    expect(isOtherTarget(event, 'a')).toBe(false);
  });

  it('is true for another event or a venue', () => {
    expect(isOtherTarget(event, 'b')).toBe(true);
    expect(isOtherTarget({ target: { kind: 'venue', id: 'a' } }, 'a')).toBe(true);
  });
});

describe('rejectionCopy', () => {
  it('lets the user scan again when they can fix it on the spot', () => {
    for (const code of [
      'tooFar',
      'lowAccuracy',
      'qrExpired',
      'invalidQr',
      'noLocation',
      'offline',
    ] as const) {
      expect(rejectionCopy({ code }, 10, 'event').canScanAgain).toBe(true);
    }
  });

  it('only closes when scanning again cannot help', () => {
    for (const code of [
      'notStarted',
      'finished',
      'unavailable',
      'alreadyCheckedIn',
      'rateLimited',
    ] as const) {
      expect(rejectionCopy({ code }, 10, 'event').canScanAgain).toBe(false);
    }
  });

  it('adds the accuracy line to "too far" only for a poor reading', () => {
    expect(rejectionCopy({ code: 'tooFar' }, 48, 'event').accuracyNote).toBe(true);
    expect(rejectionCopy({ code: 'tooFar' }, 12, 'event').accuracyNote).toBe(false);
    expect(rejectionCopy({ code: 'tooFar' }, null, 'event').accuracyNote).toBe(false);
    expect(rejectionCopy({ code: 'lowAccuracy' }, 150, 'event').accuracyNote).toBe(false);
  });

  it('says "already checked in" differently for an event and for a venue', () => {
    expect(rejectionCopy({ code: 'alreadyCheckedIn' }, null, 'event').key).toBe(
      'checkIn.errors.alreadyCheckedInEvent',
    );
    expect(rejectionCopy({ code: 'alreadyCheckedIn' }, null, 'venue').key).toBe(
      'checkIn.errors.alreadyCheckedInVenue',
    );
  });

  it('points at the translation of the code', () => {
    expect(rejectionCopy({ code: 'qrExpired' }, null, 'event').key).toBe(
      'checkIn.errors.qrExpired',
    );
  });
});
