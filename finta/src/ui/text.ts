// Texts. The Portuguese sentence is the key; {name} marks what changes. The other languages load only when chosen.
import { store } from '../meta/save.ts';
export type Lang = 'pt' | 'en' | 'es';
const DICT: Partial<Record<Lang, Record<string, string>>> = {};
const FILES = { en: () => import('../data/lingua/en.ts'), es: () => import('../data/lingua/es.ts') };
export async function language(id: Lang) { if (id !== 'pt' && !DICT[id]) try { DICT[id] = (await FILES[id]()).default; } catch { store.data.settings.lang = 'pt'; } }
export function T(text: string, v?: Record<string, string | number>): string {
  const lang = store.data.settings.lang, s = lang === 'pt' ? text : DICT[lang]?.[text] ?? text;
  return v ? s.replace(/\{(\w+)\}/g, (_, k) => { const x = String(v[k] ?? ''); return k === 'eu' || k === 'ele' ? x : DICT[lang]?.[x] ?? x; }) : s;
}
