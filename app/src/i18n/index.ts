import { ru, type Dict, type Key } from './ru';
import { en } from './en';

export type Lang = 'ru' | 'en';
export type { Key };

const DICTS: Record<Lang, Dict> = { ru, en };

/** English is the main language (the page is linked from English-speaking places); Russian comes with
 *  ?lang=ru or the panel's button, which is remembered. The browser's language is not looked at. */
function detect(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ru' || q === 'en') return q;
  try {
    const saved = localStorage.getItem('z20.lang');
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    /* storage may be blocked */
  }
  return 'en';
}

export const lang: Lang = detect();
const D = DICTS[lang];

export function t(k: Key): string {
  return D[k];
}

/** Number to text with the language's decimal separator, rounded to 0.01. */
export function nf(v: number | string): string {
  return typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', D.dec) : v;
}

/** Fill {name} placeholders. */
export function tf(k: Key, o: Record<string, number | string>): string {
  return D[k].replace(/\{(\w+)\}/g, (_, n: string) => nf(o[n]));
}

/** Switch language: remembered, then the page reloads with ?lang= and the given configuration hash. */
export function switchLang(hash = location.hash): void {
  const next: Lang = lang === 'ru' ? 'en' : 'ru';
  try {
    localStorage.setItem('z20.lang', next);
  } catch {
    /* ignore */
  }
  const u = new URL(location.href);
  u.searchParams.set('lang', next);
  u.hash = hash;
  location.href = u.toString();
}
