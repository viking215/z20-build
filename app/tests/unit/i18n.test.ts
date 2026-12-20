import { describe, it, expect } from 'vitest';
import { ru } from '../../src/i18n/ru';
import { en } from '../../src/i18n/en';

const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('dictionaries', () => {
  it('same keys in RU and EN', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ru).sort());
  });
  it('same placeholders per key', () => {
    for (const k of Object.keys(ru) as (keyof typeof ru)[]) expect(ph(en[k]), k).toEqual(ph(ru[k]));
  });
  it('no Cyrillic in EN (but the RU switch button), no empty texts', () => {
    for (const [k, v] of Object.entries(en)) {
      expect(/[А-Яа-яЁё]/.test(v), k).toBe(k === 'lang');
      expect(v.length, k).toBeGreaterThan(0);
    }
    for (const [k, v] of Object.entries(ru)) expect(v.length, k).toBeGreaterThan(0);
  });
});
