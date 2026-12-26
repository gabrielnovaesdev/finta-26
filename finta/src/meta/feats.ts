// Keeps the counters of the career, closes achievements and glues stickers. One place for all of it.
import { FEATS as LIST, type Feat } from '../data/conquistas.ts';
import { PAGES, STICKERS, type Sticker } from '../data/figurinhas.ts';
import { ALL_ITEMS, type Item } from '../data/wardrobe.ts';
import { store, type Save } from './save.ts';
import { FEATS, album, feats, key, way } from './closet.ts';
import type { Diary } from './diary.ts';
import type { Setup } from '../ai/build.ts';

export const FEAT_COINS = 40, PAGE_COINS = 80, MODES = ['career', 'cup', 'free', 'versus', 'survival', 'daily', 'skill', 'training'];
for (const f of LIST) if (f.piece) FEATS[f.piece] = { name: f.name, goal: f.goal, have: () => value(f), need: f.need };
feats.have = () => Object.keys(store.data.feats).length; album.have = () => store.data.album.length; album.all = STICKERS.length;
const open = (k: string) => { const it = byKey.get(k); return !!it && way(it).open; }, byKey = new Map(ALL_ITEMS.map(i => [key(i), i]));
// Four of them look at totals the career already keeps, so an old save starts where it was.
const TOTAL: Record<string, string> = { gol1: 'goals', gol100: 'goals', pod1: 'powers', pod100: 'powers', def1: 'defesas', def50: 'defesas' };
export function value(f: Feat, d: Save = store.data, note?: Diary): number { const old = f.now ? d.count[TOTAL[f.id] ?? 'c:' + f.id] ?? 0 : f.have!(d, open), add = note && f.now ? f.now(note) : 0; return Math.min(f.need, f.best ? Math.max(old, add) : old + add); }
export const isDone = (f: Feat) => !!store.data.feats[f.id];
// While the match runs: what has just been reached, each told once.
export function peek(note: Diary, told: Set<string>): Feat[] { const out: Feat[] = []; for (const f of LIST) if (f.now && !isDone(f) && !told.has(f.id) && value(f, store.data, note) >= f.need) { told.add(f.id); out.push(f); } return out; }
export function record(note: Diary, s: Pick<Setup, 'mode' | 'arena' | 'rival' | 'place'>) {
  const c = store.data.count, put = (k: string, n: number) => { c[k] = n; }; for (const f of LIST) if (f.now && !TOTAL[f.id]) { const add = f.now(note), old = c['c:' + f.id] ?? 0, v = f.best ? Math.max(old, add) : old + add; if (v) put('c:' + f.id, v); }
  for (const p of note.powers) store.bump('usou:' + p); for (const g of note.mine) { if (g.power) store.bump('golcom:' + g.power); store.bump('gol:' + (g.how || 'corpo')); }
  store.bump('goals', note.mine.length); store.bump('conceded', note.score[1]); store.bump('powers', note.powers.length); store.bump('defesas', note.saves); store.bump('cabeceios', note.headers); store.bump('testadas', note.nods); store.bump('peixinhos', note.dives); store.bump('traves', note.posts); store.bump('segundos', Math.round(note.steps / 60)); if (note.result === 'win' && !s.place) store.bump('arena:' + s.arena); mode(s.mode);
  const safe = note.result !== 'loss' && note.score[1] <= 1; put('cofre', safe ? (c.cofre ?? 0) + 1 : 0); put('cofreMax', Math.max(c.cofreMax ?? 0, c.cofre));
  if (s.rival) { const k = 'contra:' + s.rival; store.bump(k); if (note.result === 'win') store.bump(k + ':v'); }
}
export const mode = (id: string) => { if (MODES.includes(id)) store.bump('modo:' + id); };
export interface Closed { feats: Feat[]; stickers: Sticker[]; pages: string[]; coins: number; pieces: Item[] }
// Closes everything that is ready. Called after a match and after changes in the dressing room.
export function close(): Closed {
  const d = store.data, out: Closed = { feats: [], stickers: [], pages: [], coins: 0, pieces: [] };
  for (let turn = 0; turn < 3; turn++) { // an achievement can open a piece, and a piece a collection
    for (const s of STICKERS) if (!d.album.includes(s.id) && s.have(d)) { d.album.push(s.id); out.stickers.push(s); }
    PAGES.forEach((name, i) => { const id = 'pag' + i, list = STICKERS.filter(s => s.page === i); if (!d.pages.includes(id) && list.every(s => d.album.includes(s.id))) { d.pages.push(id); out.pages.push(name); out.coins += PAGE_COINS; } });
    for (const f of LIST) if (!d.feats[f.id] && value(f) >= f.need) { d.feats[f.id] = Math.max(1, d.matches); out.feats.push(f); out.coins += FEAT_COINS; if (f.piece && !d.owned.includes(f.piece)) { d.owned.push(f.piece); out.pieces.push(byKey.get(f.piece)!); } }
  }
  d.coins += out.coins; if (out.coins || out.stickers.length) store.write(); return out;
}
