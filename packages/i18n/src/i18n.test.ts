import en from './locales/en.json';
import pl from './locales/pl.json';

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

/** Plural forms differ per language (PL: one/few/many/other, EN: one/other), so compare base keys. */
function baseKeys(tree: Tree): string[] {
  return [
    ...new Set([...flatten(tree).keys()].map((key) => key.replace(PLURAL_SUFFIX, ''))),
  ].sort();
}

describe('translations', () => {
  it('PL and EN define the same keys', () => {
    expect(baseKeys(en)).toEqual(baseKeys(pl));
  });

  it.each([
    ['pl', pl],
    ['en', en],
  ])('%s has no empty strings', (_, tree) => {
    for (const [key, value] of flatten(tree)) {
      expect({ key, empty: value.trim() === '' }).toEqual({ key, empty: false });
    }
  });

  it('PL plurals cover one, few, many and other', () => {
    const keys = [...flatten(pl).keys()].filter((key) => PLURAL_SUFFIX.test(key));
    const groups = new Set(keys.map((key) => key.replace(PLURAL_SUFFIX, '')));
    for (const group of groups) {
      for (const form of ['one', 'few', 'many', 'other']) {
        expect(keys).toContain(`${group}_${form}`);
      }
    }
  });

  it('interpolation variables match between languages', () => {
    const vars = (s: string) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();
    const enFlat = flatten(en);
    for (const [key, value] of flatten(pl)) {
      const base = key.replace(PLURAL_SUFFIX, '');
      const enValue = enFlat.get(key) ?? enFlat.get(`${base}_other`);
      if (enValue !== undefined)
        expect({ key, vars: vars(enValue) }).toEqual({ key, vars: vars(value) });
    }
  });
});
