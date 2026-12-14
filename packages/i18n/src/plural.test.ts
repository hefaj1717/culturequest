import { installPluralRules, pluralCategory, SimplePluralRules } from './plural';

const integers = Array.from({ length: 1001 }, (_, i) => i);
const fractions = [0.5, 1.5, 2.5, 5.25, 22.1];

describe('pluralCategory', () => {
  it.each(['pl', 'en'])('matches CLDR (Intl.PluralRules in Node) for %s', (locale) => {
    const reference = new Intl.PluralRules(locale);
    for (const n of [...integers, ...fractions]) {
      expect({ n, category: pluralCategory(locale, n) }).toEqual({
        n,
        category: reference.select(n),
      });
    }
  });

  it('declines tokens the Polish way', () => {
    expect([1, 2, 5, 12, 22, 25, 35, 101, 1.5].map((n) => pluralCategory('pl', n))).toEqual([
      'one',
      'few',
      'many',
      'many',
      'few',
      'many',
      'many',
      'many',
      'other',
    ]);
  });
});

describe('installPluralRules', () => {
  const original = Intl.PluralRules;
  afterEach(() => {
    Object.defineProperty(Intl, 'PluralRules', {
      value: original,
      configurable: true,
      writable: true,
    });
  });

  it('leaves a working Intl.PluralRules alone', () => {
    expect(installPluralRules()).toBe(false);
    expect(Intl.PluralRules).toBe(original);
  });

  it('fills in when the engine has no Intl.PluralRules (Hermes)', () => {
    Object.defineProperty(Intl, 'PluralRules', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    expect(installPluralRules()).toBe(true);
    expect(Intl.PluralRules).toBe(SimplePluralRules);
    expect(new Intl.PluralRules('pl').resolvedOptions().pluralCategories).toEqual([
      'one',
      'few',
      'many',
      'other',
    ]);
  });
});
