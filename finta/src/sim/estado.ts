// A match can be photographed and put back exactly as it was. The online mode uses it to correct a guess about the other person.
import { Dice } from './field.ts';
import { Match } from './match.ts';
import { Powers } from './powers.ts';

const FIXED = ['rules', 'body', 'feel', 'surface', 'brains', 'aim', 'scenario', 'events']; // never change during an online match
function dup(v: any, seen: Map<any, any>): any {
  if (v === null || typeof v !== 'object') return v; const was = seen.get(v); if (was) return was;
  if (Array.isArray(v)) { const l: any[] = []; seen.set(v, l); for (const x of v) l.push(dup(x, seen)); return l; }
  const o = Object.create(Object.getPrototypeOf(v)); seen.set(v, o); for (const k of Object.keys(v)) if (typeof v[k] !== 'function') o[k] = dup(v[k], seen); return o;
}
export function photo(m: Match): Match { const o = Object.create(Match.prototype), seen = new Map<any, any>([[m, o]]), a = m as any; for (const k of Object.keys(a)) if (typeof a[k] !== 'function') o[k] = FIXED.includes(k) ? a[k] : dup(a[k], seen); return o; }
export function restore(m: Match, shot: Match) { const seen = new Map<any, any>([[shot, m]]), a = shot as any; for (const k of Object.keys(a)) if (!FIXED.includes(k)) (m as any)[k] = dup(a[k], seen); }

// The same photo as text, for the other side of the net. Objects seen twice are written once.
const KINDS: Record<string, object> = { Dice: Dice.prototype, Powers: Powers.prototype };
export function pack(m: Match): string {
  const ids = new Map<any, number>([[m, 0]]), put = (v: any): any => {
    if (v === null || typeof v !== 'object') return v; if (ids.has(v)) return { $: ids.get(v) }; ids.set(v, ids.size); const id = ids.get(v)!;
    if (Array.isArray(v)) return { $a: id, l: v.map(put) }; const kind = Object.keys(KINDS).find(k => KINDS[k] === Object.getPrototypeOf(v)); return { $o: id, k: kind, f: fields(v) };
  }, fields = (v: any) => { const f: Record<string, any> = {}; for (const k of Object.keys(v)) if (typeof v[k] !== 'function' && !(v === m && FIXED.includes(k))) f[k] = put(v[k]); return f; };
  return JSON.stringify(fields(m));
}
export function unpack(m: Match, text: string): Match {
  const o = Object.create(Match.prototype), made = new Map<number, any>([[0, o]]), get = (v: any): any => {
    if (v === null || typeof v !== 'object') return v; if ('$' in v) return made.get(v.$);
    if ('$a' in v) { const l: any[] = []; made.set(v.$a, l); for (const x of v.l) l.push(get(x)); return l; } const x = Object.create(KINDS[v.k] ?? Object.prototype); made.set(v.$o, x); fill(x, v.f); return x;
  }, fill = (x: any, f: any) => { for (const k of Object.keys(f)) if (!k.startsWith('__')) x[k] = get(f[k]); };
  for (const k of FIXED) (o as any)[k] = (m as any)[k]; fill(o, JSON.parse(text)); if (!(o.powers instanceof Powers) || !(o.dice instanceof Dice) || !Number.isFinite(o.ball?.x) || !Number.isFinite(o.player?.x) || !Number.isFinite(o.bot?.x)) throw new Error('state'); return o;
}
// A short number that tells two matches apart. Rounded, so the last bits of two different machines do not matter.
export function mark(m: Match): number { const r = (n: number) => Math.round(n * 100), s = [m.now, m.phase, m.timer, m.score.player, m.score.bot, m.dice.seed, ...[m.ball, m.player, m.bot].flatMap(o => [r(o.x), r(o.y), r(o.vx), r(o.vy)])].join(); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
