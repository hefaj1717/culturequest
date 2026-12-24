import {
  defaultNamespace,
  resources,
  SimplePluralRules,
  type PluralCategory,
} from '@culturequest/i18n';
import i18next from 'i18next';

type Tree = { [key: string]: string | Tree };

const PLURAL_SUFFIX = /_(one|few|many|other)$/;

function flatKeys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flatKeys(value, path);
  });
}

/** Every key with a number in it: "profile.tokens", "events.going", … */
const pluralKeys = [
  ...new Set(
    flatKeys(resources.pl.translation)
      .filter((key) => PLURAL_SUFFIX.test(key))
      .map((key) => key.replace(PLURAL_SUFFIX, '')),
  ),
];

/** 1 żeton, 2 żetony, 5 żetonów, 12 żetonów, 22 żetony, 25/35/101 żetonów. */
const cases: [number, PluralCategory][] = [
  [1, 'one'],
  [2, 'few'],
  [5, 'many'],
  [12, 'many'],
  [22, 'few'],
  [25, 'many'],
  [35, 'many'],
  [101, 'many'],
];

// Values for the other placeholders ("{{done}} z {{count}} miejsc").
const vars = { done: 3, collected: 3 };

/** Keys here are built at runtime, so they cannot match i18next's typed key union. */
type LooseT = (key: string, options: Record<string, unknown>) => string;

async function polishT(): Promise<LooseT> {
  const instance = i18next.createInstance();
  await instance.init({
    resources,
    lng: 'pl',
    defaultNS: defaultNamespace,
    interpolation: { escapeValue: false },
  });
  return instance.t as unknown as LooseT;
}

describe.each([
  ['Intl.PluralRules of the engine', false],
  ['our fallback (Hermes has no Intl.PluralRules)', true],
])('Polish plurals with %s', (_, useFallback) => {
  const original = Intl.PluralRules;
  let t: LooseT;

  beforeAll(async () => {
    if (useFallback) {
      Object.defineProperty(Intl, 'PluralRules', {
        value: SimplePluralRules,
        configurable: true,
        writable: true,
      });
    }
    t = await polishT();
  });

  afterAll(() => {
    Object.defineProperty(Intl, 'PluralRules', {
      value: original,
      configurable: true,
      writable: true,
    });
  });

  it('finds plural keys to check', () => {
    expect(pluralKeys).toEqual(expect.arrayContaining(['profile.tokens', 'events.going']));
  });

  it.each(pluralKeys)('%s uses the right form for 1, 2, 5, 12, 22, 25, 35, 101', (key) => {
    for (const [count, form] of cases) {
      const expected = t(`${key}_${form}`, { ...vars, count });
      expect({ count, text: t(key, { ...vars, count }) }).toEqual({ count, text: expected });
    }
  });

  it('says "35 żetonów do wydania"', () => {
    expect(t('profile.tokens', { count: 35 })).toBe('35 żetonów do wydania');
    expect(t('profile.tokens', { count: 22 })).toBe('22 żetony do wydania');
    expect(t('profile.tokens', { count: 1 })).toBe('1 żeton do wydania');
    // Fractions take the "other" form: "1,5 żetonu".
    expect(t('rewards.cost', { count: 1.5 })).toMatch(/ żetonu$/);
  });

  it('says "Brakuje 1 żetonu", "Brakuje 22 żetonów", "Raz na 7 dni"', () => {
    expect(t('rewards.cost', { count: 22 })).toBe('22 żetony');
    expect(t('rewards.cost', { count: 25 })).toBe('25 żetonów');
    expect(t('rewards.state.missing', { count: 1 })).toBe('Brakuje 1 żetonu');
    expect(t('rewards.state.missing', { count: 22 })).toBe('Brakuje 22 żetonów');
    expect(t('rewards.details.cooldownRule', { count: 1 })).toBe('Raz dziennie');
    expect(t('rewards.details.cooldownRule', { count: 7 })).toBe('Raz na 7 dni');
  });
});
