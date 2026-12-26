// Texts. The Portuguese sentence is the key; {name} marks what changes.
import { store } from '../meta/save.ts';
export const DICT: Record<'en' | 'es', Record<string, string>> = { en: {}, es: {} };
export function T(text: string, v?: Record<string, string | number>): string {
  const lang = store.data.settings.lang, s = lang === 'pt' ? text : DICT[lang][text] ?? text;
  return v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')) : s;
}
