// Who owns what, how a piece opens and how much is missing.
import { T } from '../ui/text.ts';
import { ALL_ITEMS, CATEGORIES, PRICES, SETS, itemOf, type Item } from '../data/wardrobe.ts';
import type { Look } from '../data/kit.ts';
import { RIVALS } from '../data/rivals.ts';
import { levelOf, store } from './save.ts';

import { bits, chapterOpen, leagueBest } from './economy.ts';
export const chapterStars = (c: number) => { const list = RIVALS.filter(r => r.chapter === c); return { have: list.reduce((n, r) => n + bits(store.data.stars[r.id] ?? 0), 0), all: list.length * 3 }; };
export const key = (it: { cat: string; n: number }) => it.cat + ':' + it.n;
export const titles = () => Object.values(store.data.titles).reduce((a, b) => a + b, 0);
// Pieces of one collection open one after another, from the plainest to the rarest.
const LINE: Record<string, Item[]> = {}; for (const it of ALL_ITEMS) if (it.set) (LINE[it.set] ??= []).push(it); for (const l of Object.values(LINE)) l.sort((a, b) => a.grade - b.grade);
export const setItems = (id: string) => LINE[id] ?? [];
export interface Way { open: boolean; text: string; have?: number; need?: number; price?: number }
export const FEATS: Record<string, { name: string; goal: string; have(): number; need: number }> = {}; // filled by feats.ts: piece → achievement
export const album = { have: () => 0, all: 60 }, feats = { have: () => 0 };
export function way(it: Item): Way {
  const d = store.data, line = it.set ? setItems(it.set) : [], at = line.indexOf(it) + 1, share = (all: number) => Math.max(1, Math.ceil(at * all / line.length)), of = (have: number, need: number, text: string): Way => ({ open: have >= need, have: Math.min(have, need), need, text });
  const [kind, arg] = it.how.split(':'); if (kind === 'inicio' || d.owned.includes(key(it))) return { open: true, text: '' };
  if (kind === 'loja') return { open: false, text: T('Na loja por {n} fichas', { n: PRICES[it.grade] }), price: PRICES[it.grade], have: Math.min(d.coins, PRICES[it.grade]), need: PRICES[it.grade] };
  if (kind === 'nivel') { const n = line.length ? Number(arg) - line.length + at : Number(arg); return of(levelOf(d.xp).level, n, T('Chegue ao nível {n}', { n })); }
  if (kind === 'cap') { const s = chapterStars(Number(arg)), n = share(s.all || 9); return of(s.have, n, T(n === 1 ? 'Junte 1 estrela no capítulo {c}' : 'Junte {n} estrelas no capítulo {c}', { n, c: arg })); }
  if (kind === 'conq') { const n = share(36); return of(feats.have(), n, T('Complete {n} conquistas', { n })); }
  if (kind === 'album') { const n = share(album.all); return of(album.have(), n, T(n === 1 ? 'Junte 1 figurinha' : 'Junte {n} figurinhas', { n })); }
  if (kind === 'copa') return of(titles(), at, at === 1 ? T('Vença uma copa') : T('Vença {n} copas', { n: at }));
  if (kind === 'liga') { const n = share(4), l = store.data.league as { best?: number; titles?: number } | null; return of(4 - (l?.best ?? 4) + (l?.titles ? 1 : 0), n, T(['', 'Suba para a terceira divisão da Liga', 'Suba para a segunda divisão da Liga', 'Suba para a primeira divisão da Liga', 'Vença a primeira divisão da Liga'][n])); }
  if (kind === 'deus') return { open: d.proWins > 0, text: T('Vença ECLIPSE no Profissional') };
  if (kind === 'lua') return { open: !!d.stars.luanova, text: T('Vença LUA NOVA') };
  const f = FEATS[key(it)]; return { open: false, text: f ? T('Conquista {n}: {g}', { n: T(f.name), g: T(f.goal) }) : T('Conquista especial'), ...(f && f.need > 1 ? { have: f.have(), need: f.need } : {}) };
}
// Places open with the chapters; the three of the published game never close. Two are prizes: the parade for the full album, the crown for DEUS.
export const placeOpen = (a: { id: string; chapter: number; prize?: string }) => !a.prize ? ['luzes', 'porto', 'costa'].includes(a.id) || chapterOpen(a.chapter) : (a.prize === 'deus' ? store.data.proWins > 0 : a.prize === 'liga' ? leagueBest() <= 3 : album.have() >= album.all);
export const owns = (cat: string, n: number) => { const it = itemOf(cat, n); return !it || way(it).open; };
export function buy(it: Item) { const w = way(it), d = store.data; if (w.open || w.price === undefined || d.coins < w.price) return false; d.coins -= w.price; d.owned.push(key(it)); store.write(); return true; }
export const openCount = () => ALL_ITEMS.filter(i => way(i).open).length;
export function setBonus(look: Look, id: string) { const l = setItems(id); return { worn: l.filter(i => Number(look[i.cat]) === i.n).length, all: l.length, name: SETS[id].name }; }

// A look as a short text: the categories in order, then colours, name and crest.
const EXTRA = ['hairColor', 'hair2', 'own', 'crest'] as const;
export function encode(look: Look) { return 'F26-' + CATEGORIES.map(c => Number(look[c.id] ?? (c.id === 'build' ? 1 : 0)).toString(36)).join('.') + '~' + EXTRA.map(k => String(look[k] ?? '').replaceAll('#', '')).join('~'); }
export function decode(code: string): Partial<Look> | null {
  const m = /^\s*F26-([0-9a-z.]+)~([^~]*)~([^~]*)~([^~]*)~([^~]*)\s*$/i.exec(code); if (!m) return null; const v = m[1].split('.'), out: Record<string, number | string> = {}; if (v.length !== CATEGORIES.length) return null;
  CATEGORIES.forEach((c, i) => { const n = parseInt(v[i], 36), first = c.items[0].n; out[c.id] = c.items.some(x => x.n === n) || n === 0 && c.none ? n : first; });
  const colour = (s: string) => /^[0-9a-f]{6}$/i.test(s) ? '#' + s : ''; out.hairColor = colour(m[2]) || '#1b1512'; out.hair2 = colour(m[3]); const own = m[4].split(','); if (own.length === 5 && /^[a-z]+$/.test(own[0]) && /^[a-z]+$/.test(own[1])) out.own = [own[0], own[1], ...own.slice(2).map(x => colour(x) || '#ffffff')].join(); const cr = m[5].split(','); if (cr.length === 4) out.crest = [Number(cr[0]) % 5 || 0, Number(cr[1]) % 10 || 0, colour(cr[2]) || '#f2c55c', colour(cr[3]) || '#ffffff'].join();
  return out as Partial<Look>;
}
// Borrowed looks lose what is still closed.
export function allowed(look: Partial<Look>): Look { const now = store.data.look, out = { ...now, ...look } as Look; for (const c of CATEGORIES) if (!owns(c.id, Number(out[c.id] ?? 0))) out[c.id] = owns(c.id, Number(now[c.id] ?? 0)) ? now[c.id] ?? 0 : c.items.find(i => i.how === 'inicio')?.n ?? 0; return out; }
export function shuffle(everything = false): Partial<Look> {
  const r = (n: number) => Math.floor(Math.random() * n), out: Record<string, number | string> = {}; for (const c of CATEGORIES) { const list = c.items.filter(i => everything || way(i).open).map(i => i.n), rare = ['tattoo', 'body', 'face', 'beard', 'hat', 'eyes', 'gear', 'back'].includes(c.id); if (c.none !== null) list.push(0); out[c.id] = rare && r(5) < 3 ? 0 : list[r(list.length)] ?? 0; }
  out.hairColor = ['#1b1512', '#3b2418', '#6b3f22', '#b5742e', '#ffd700', '#e6cf94', '#d8dde8', '#c43c4b', '#3a6fd8', '#22a06b', '#ff4f8a', '#7a4fd6'][r(12)]; out.hair2 = r(4) ? '' : ['#ffd23d', '#ffffff', '#ff4f8a', '#3df2ff'][r(4)]; return out as Partial<Look>;
}
