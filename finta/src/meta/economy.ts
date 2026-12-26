// The rhythm of the prizes: experience, tokens, what each level gives and which powers are in the draw.
import type { LevelId } from '../data/levels.ts';
import { ALL_ITEMS, GRADES, type Item } from '../data/wardrobe.ts';
import { CLASSIC, POWERS } from '../data/powers.ts';
import { RIVALS, bossOf } from '../data/rivals.ts';
import { levelOf, store, type Save } from './save.ts';

export const MULT: Record<LevelId, number> = { easy: 1, normal: 1.3, hard: 1.7, pro: 2.2 }, COINS = { win: 30, tie: 15, loss: 10 } as const, CONTRACT = { coins: 20, xp: 60 }, TOP = 50;
// XP of one match before the bonus of the level: result, goals, powers and the run of wins.
export const xpOf = (o: { result: 'win' | 'tie' | 'loss'; goals: number; powers: number; streak: number; bonus?: number; level: LevelId }) => Math.round(({ win: 100, tie: 40, loss: 20 }[o.result] + Math.min(o.goals, 8) * 15 + Math.min(o.powers, 6) * 10 + (o.result === 'win' ? 25 * Math.min(Math.max(0, o.streak - 1), 4) : 0) + (o.bonus ?? 0)) * MULT[o.level]);
// Powers that arrive by level; the others arrive with the bosses, for both sides of the pitch.
export const BY_LEVEL: Record<number, string> = { 5: 'magnet', 12: 'ice', 20: 'swirl', 30: 'colossus' };
export function pool(d: Save = store.data): string[] { const l = levelOf(d.xp).level; return [...CLASSIC, ...RIVALS.filter(r => r.power && d.stars[r.id]).map(r => r.power!), ...Object.entries(BY_LEVEL).filter(([n]) => l >= Number(n)).map(([, p]) => p)]; }
export function powerWay(id: string): string { const boss = RIVALS.find(r => r.power === id), l = Object.entries(BY_LEVEL).find(([, p]) => p === id); return boss ? boss.name : l ? l[0] : ''; }
export interface Prize { coins: number; power?: string; pick?: boolean; piece?: Item; text: string }
const RETRO = ALL_ITEMS.filter(i => i.set === 'retro').sort((a, b) => a.grade - b.grade);
export function prizeOf(level: number): Prize {
  const coins = 20 + Math.min(level, TOP) * 2, power = BY_LEVEL[level], pick = level % 5 === 0 && level <= TOP, piece = level === 8 ? ALL_ITEMS.find(i => i.cat === 'clothes' && i.n === 99) : RETRO[level - 26 + RETRO.length];
  return { coins, power, pick, piece, text: power ? 'Poder ' + POWERS[power].name : piece ? piece.name : pick ? 'Escolha 1 de 3 peças' : coins + ' fichas' };
}
// The choice of every fifth level: three closed pieces, better as the level grows. The same three until one is taken.
export const picksLeft = (d: Save = store.data) => Math.max(0, Math.floor(Math.min(levelOf(d.xp).level, TOP) / 5) - d.picks);
export function choices(d: Save = store.data): Item[] {
  const turn = d.picks + 1, max = Math.min(4, 1 + Math.ceil(turn / 2)), list = ALL_ITEMS.filter(i => i.how === 'loja' && i.grade <= max && i.grade >= Math.max(1, max - 1) && !d.owned.includes(i.cat + ':' + i.n)), out: Item[] = []; let k = turn * 48271 + 11;
  const from = list.length >= 3 ? list : ALL_ITEMS.filter(i => i.how === 'loja' && !d.owned.includes(i.cat + ':' + i.n)); while (out.length < Math.min(3, from.length)) { k = k * 16807 % 2147483647; const it = from[k % from.length]; if (!out.includes(it) && !(from.length > 6 && out.some(o => o.cat === it.cat))) out.push(it); } return out;
}
export function take(it: Item) { const d = store.data; if (!picksLeft(d) || !choices(d).includes(it)) return false; d.picks++; d.owned.push(it.cat + ':' + it.n); store.write(); return true; }
// Chapters open one after another. A save from the published game starts where it was.
export const chapterOpen = (c: number, d: Save = store.data): boolean => c <= 1 || !!d.stars[bossOf(c - 1).id] || RIVALS.some(r => r.chapter >= c && d.stars[r.id]);
// The best division reached so far: 4 is where everyone starts, 1 is the highest.
export const leagueBest = (d: Save = store.data): number => Number((d.league as { best?: number } | null)?.best ?? 4);
export const rivalOpen = (id: string, d: Save = store.data): boolean => { const r = RIVALS.find(x => x.id === id); return id === 'luanova' ? starsOf(d) >= 72 : id === 'sombra' ? !!d.stars.eclipse : id === 'abissal' ? leagueBest(d) <= 2 : !!r && chapterOpen(r.chapter, d) && (!r.boss || !!d.stars[id] || r.chapter < 8 && chapterOpen(r.chapter + 1, d) || RIVALS.filter(x => x.chapter === r.chapter && !x.boss).every(x => d.stars[x.id])); };
export const bits = (n: number) => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
export const starsOf = (d: Save = store.data) => RIVALS.reduce((n, r) => n + bits(d.stars[r.id] ?? 0), 0);
export const GRADE = (g: number) => GRADES[g];
