// Arenas made by the player: a scenery that exists, a floor, an air and up to three platforms. What is on one half is mirrored on the other, so no side starts ahead.
import { W, type Platform } from '../sim/field.ts';
import { SURFACES } from '../sim/feel.ts';
import { ARENAS, arenaOf, type PlaceRule } from './arenas.ts';
export interface Plat { x: number; y: number; w: number; move: boolean }
export interface Own { name: string; base: string; floor: string; air: 'leve' | 'normal' | 'pesado'; wave: '' | 'vento' | 'lua'; walls: boolean; plats: Plat[] }
export const LIMIT = 6, PLATS = 3, WIDTHS = [100, 140, 200], LOW = 400, HIGH = 230, LEFT_END = 130, SWAY = 70, AIRS: [Own['air'], string][] = [['leve', 'Leve'], ['normal', 'Normal'], ['pesado', 'Pesado']], WAVES: [Own['wave'], string][] = [['', 'Nada'], ['vento', 'Vento'], ['lua', 'Gravidade lunar']];
export const fresh = (n = 1): Own => ({ name: 'Arena ' + n, base: 'luzes', floor: 'quadra', air: 'normal', wave: '', walls: false, plats: [{ x: 260, y: 330, w: 140, move: false }] });
const snap = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v / 10) * 10));
// A platform at the middle is one; anywhere else it has a twin on the other side.
export const middle = (p: Plat) => p.x + p.w / 2 >= W / 2 - 30;
export function fit(p: Plat): Plat { const w = WIDTHS.includes(p.w) ? p.w : 140, y = snap(p.y, HIGH, LOW), x = snap(p.x, LEFT_END, W / 2 - w / 2), q = { x, y, w, move: !!p.move }; if (middle(q)) return { ...q, x: W / 2 - w / 2 }; return { ...q, x: Math.min(x, W / 2 - w - 40) }; }
const span = (p: Plat): [number, number] => { const s = p.move ? SWAY : 0; return [Math.max(LEFT_END - 20, p.x - s), p.x + p.w + s]; };
// Two platforms may share a column only when the ball and a head fit between them.
export const clash = (a: Plat, b: Plat) => { const [a0, a1] = span(a), [b0, b1] = span(b); return a0 < b1 + 60 && b0 < a1 + 60 && Math.abs(a.y - b.y) < 90; };
export function clean(x: any): Own | null {
  if (!x || typeof x !== 'object' || !ARENAS.some(a => a.id === x.base) || !Object.hasOwn(SURFACES, x.floor) || !Array.isArray(x.plats)) return null; const plats: Plat[] = [];
  for (const p of x.plats.slice(0, PLATS)) { if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null; const q = fit(p); if (!plats.some(o => clash(o, q))) plats.push(q); }
  return { name: String(x.name ?? '').replace(/[^\p{L}\p{N} .!\u0027-]/gu, '').trim().slice(0, 18) || 'Arena', base: x.base, floor: x.floor, air: AIRS.some(a => a[0] === x.air) ? x.air : 'normal', wave: WAVES.some(a => a[0] === x.wave) ? x.wave : '', walls: !!x.walls, plats };
}
export function ruleOf(o: Own): PlaceRule {
  const platforms: Platform[] = o.plats.flatMap(p => { const one = (x: number, side: number): Platform => ({ x, y: p.y, width: p.w, height: 14, ...(p.move ? { vx: 1.6 * side, minX: Math.max(LEFT_END - 20, x - SWAY), maxX: Math.min(W - LEFT_END + 20, x + p.w + SWAY) } : {}) }); return middle(p) ? [one(p.x, 1)] : [one(p.x, 1), one(W - p.x - p.w, -1)]; });
  return { surface: o.floor, gravity: { leve: .8, normal: 1, pesado: 1.15 }[o.air], platforms, ...(o.base === 'laje' ? { line: arenaOf('laje').own.line } : {}) /* the clothesline is part of that scenery */, ...(o.walls ? { fence: .98 } : {}), ...(o.wave === 'vento' ? { wave: { kind: 'vento', first: 600, every: 900, warn: 120, last: 170, power: .046 } } : o.wave === 'lua' ? { wave: { kind: 'lua', first: 540, every: 840, warn: 120, last: 210, power: .45 } } : {}) };
}
// A short code to send to a friend.
export const encode = (o: Own) => 'F26A.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([o.name, o.base, o.floor, o.air, o.wave, +o.walls, o.plats.map(p => [p.x, p.y, p.w, +p.move])])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function decode(text: string): Own | null { try { const m = /^F26A\.([\w-]{8,900})$/.exec(text.trim()); if (!m) return null; const [name, base, floor, air, wave, walls, plats] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return clean({ name, base, floor, air, wave, walls: !!walls, plats: plats.map((p: any) => ({ x: p[0], y: p[1], w: p[2], move: !!p[3] })) }); } catch { return null; } }
