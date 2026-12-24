import { renderHook } from '@testing-library/react-native';

import i18n from '@/lib/i18n';

import type { Reward } from './types';
import { useRewardLabels, warsawToday } from './useRewardLabels';

const base: Reward = {
  id: 'r1',
  title: 'Śniadanie',
  description: null,
  tokenCost: 25,
  partner: { id: 'p1', name: 'Kawiarnia Ratuszowa', address: null },
  imageUrl: null,
  imageBlurhash: null,
  availability: { from: null, until: null, days: null, startTime: null, endTime: null },
  cooldownDays: 7,
  openNow: true,
  stockLeft: null,
  cooldownUntil: null,
  activeRedemption: null,
};
const now = new Date('2026-12-24T10:00:00Z');

async function labels(language: 'pl' | 'en') {
  await i18n.changeLanguage(language);
  return (await renderHook(() => useRewardLabels())).result.current;
}

afterAll(() => i18n.changeLanguage('pl'));

describe('useRewardLabels', () => {
  it.each([
    [1, '1 żeton', 'Brakuje 1 żetonu'],
    [2, '2 żetony', 'Brakuje 2 żetonów'],
    [5, '5 żetonów', 'Brakuje 5 żetonów'],
    [12, '12 żetonów', 'Brakuje 12 żetonów'],
    [22, '22 żetony', 'Brakuje 22 żetonów'],
    [25, '25 żetonów', 'Brakuje 25 żetonów'],
  ])('PL: %i → "%s", "%s"', async (count, cost, missing) => {
    const l = await labels('pl');
    expect(l.cost(count)).toBe(cost);
    expect(l.listState(base, { kind: 'missingTokens', missing: count }, now)).toBe(missing);
  });

  it.each([
    [1, '1 token', '1 more token needed'],
    [5, '5 tokens', '5 more tokens needed'],
  ])('EN: %i → "%s", "%s"', async (count, cost, missing) => {
    const l = await labels('en');
    expect(l.cost(count)).toBe(cost);
    expect(l.listState(base, { kind: 'missingTokens', missing: count }, now)).toBe(missing);
  });

  it('shows the cooldown on the Lublin clock, not the phone zone', async () => {
    // Pretend the phone is set to New York: formatters without an explicit zone use it.
    const RealDateTimeFormat = Intl.DateTimeFormat;
    const spy = jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(
      (locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) =>
        new RealDateTimeFormat(locales, {
          ...options,
          timeZone: options?.timeZone ?? 'America/New_York',
        }),
    );
    const l = await labels('pl');
    // 23:30 UTC on 31 December is 0:30 on 1 January in Lublin (CET, UTC+1).
    expect(l.listState(base, { kind: 'cooldown', until: '2026-12-31T23:30:00Z' }, now)).toBe(
      'Znowu od 1 stycznia, 00:30',
    );
    // Sanity check: the phone's own zone really is different here.
    expect(
      new Intl.DateTimeFormat('pl-PL', { hour: 'numeric' }).format(
        new Date('2026-12-31T23:30:00Z'),
      ),
    ).toBe('18');
    spy.mockRestore();
  });

  it('describes opening hours with weekday runs', async () => {
    const l = await labels('pl');
    const weekdays = {
      ...base.availability,
      days: [1, 2, 3, 4, 5],
      startTime: '08:00:00',
      endTime: '11:00:00',
    };
    expect(l.schedule(weekdays)).toBe('pon.–pt. 8:00–11:00');
    expect(l.schedule({ ...base.availability, days: [6, 7] })).toBe('sob., niedz.');
    expect(l.schedule({ ...base.availability, startTime: '12:00:00', endTime: '16:00:00' })).toBe(
      'codziennie 12:00–16:00',
    );
    expect(l.schedule(base.availability)).toBeNull();
    expect(l.listState({ ...base, availability: weekdays }, { kind: 'closed' }, now)).toBe(
      'Do odebrania pon.–pt. 8:00–11:00',
    );
  });

  it('knows the Lublin calendar day around midnight', () => {
    expect(warsawToday(new Date('2026-12-31T22:59:00Z'))).toBe('2026-12-31');
    expect(warsawToday(new Date('2026-12-31T23:01:00Z'))).toBe('2027-01-01');
  });

  it('says when an offer starts if it opens on a later day in Lublin', async () => {
    const l = await labels('pl');
    const later = { ...base, availability: { ...base.availability, from: '2027-01-05' } };
    expect(l.listState(later, { kind: 'closed' }, now)).toBe('Do odebrania od 5 stycznia');
  });

  it('has a sentence for every details state except ready', async () => {
    const l = await labels('pl');
    expect(l.detailsState(base, { kind: 'ready' }, now)).toBeNull();
    expect(l.detailsState(base, { kind: 'outOfStock' }, now)).toBe(
      'Chwilowo brak. Zajrzyj później.',
    );
    expect(l.detailsState(base, { kind: 'missingTokens', missing: 15 }, now)).toBe(
      'Brakuje Ci 15 żetonów. Żetony dostajesz za check-iny.',
    );
  });
});
