import en from '../en.json';
import fr from '../fr.json';

type Dict = { [key: string]: string | Dict };

function keys(dict: Dict, prefix = ''): string[] {
  return Object.entries(dict).flatMap(([k, v]) =>
    typeof v === 'string' ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`),
  );
}

function placeholders(dict: Dict): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const key of keys(dict)) {
    const value = key.split('.').reduce<string | Dict>((d, k) => (d as Dict)[k], dict) as string;
    out[key] = [...value.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();
  }
  return out;
}

describe('translations', () => {
  it('French and English have exactly the same keys', () => {
    expect(keys(en as Dict).sort()).toEqual(keys(fr as Dict).sort());
  });

  it('use the same {{placeholders}} in both languages', () => {
    expect(placeholders(en as Dict)).toEqual(placeholders(fr as Dict));
  });

  it('have no empty strings', () => {
    for (const dict of [fr, en] as Dict[]) {
      const empty = keys(dict).filter(
        (k) => k.split('.').reduce<string | Dict>((d, p) => (d as Dict)[p], dict) === '',
      );
      expect(empty).toEqual([]);
    }
  });
});
