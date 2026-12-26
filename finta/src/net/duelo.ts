// Two machines, one match. Each side plays at once with what it knows, guesses that the other keeps doing the same,
// and when the real command arrives and is different, goes back to that step and plays it again. No screen and no network here.
import { HEAD, HOLD, JUMP, KICK, LEFT, RIGHT, type Event, type Match } from '../sim/match.ts';
import type { Side } from '../sim/field.ts';
import { mark, pack, photo, restore, unpack } from '../sim/estado.ts';

export const DELAY = 3, MAX = 10; // steps between the key and the pitch, and how far a guess may go
const KEPT = 48, EVERY = 60, KEYS = LEFT | RIGHT | JUMP | KICK | HOLD | HEAD;
// These change the score or the rules: they are told only when nobody can take them back.
const SURE = new Set(['goal', 'end', 'kickoff', 'power', 'suffer', 'spawn', 'start', 'count']);
export interface Wire { fast(text: string): void; safe(text: string): void }
export class Duel {
  readonly m: Match; readonly me: Side; private wire: Wire; private host: boolean;
  frame = 0; known = -1; done = false; fixes = 0; deepest = 0; skipped = 0; waiting = 0; repaired = 0; // the last ones are for measuring
  private mine: number[] = []; private theirs: number[] = []; private used: number[] = []; private photos: Match[] = []; private made: Event[][] = [];
  private wrong = Infinity; private acked = -1; private told = -1; private last = new Map<string, number>(); private late: Event[] = []; private at = 0; private ahead = 0; private rest = 0; private marks = new Map<number, number>(); private checked = 0; private asked = -999;
  constructor(m: Match, me: Side, wire: Wire) { this.m = m; this.me = me; this.wire = wire; this.host = me === 'player'; for (let i = 0; i < DELAY; i++) { this.mine[i] = 0; this.theirs[i] = 0; } this.known = DELAY - 1; }
  // The other person probably keeps walking the same way. Presses are never guessed.
  private guess() { return (this.theirs[this.known] ?? 0) & (LEFT | RIGHT | HOLD); }
  private play(f: number): Event[] { this.photos[f] = photo(this.m); delete this.photos[f - KEPT]; const o = this.theirs[f] ?? this.guess(); this.used[f] = o; return this.made[f] = this.m.step(this.me === 'player' ? { player: this.mine[f], bot: o } : { player: o, bot: this.mine[f] }); }
  private fix() {
    if (this.wrong >= this.frame) { this.wrong = Infinity; return; } const from = this.wrong; this.wrong = Infinity; restore(this.m, this.photos[from]); this.fixes++; this.deepest = Math.max(this.deepest, this.frame - from);
    for (let f = from; f < this.frame; f++) for (const e of this.play(f)) if (!SURE.has(e.type) && this.fresh(e, f)) this.late.push(e);
  }
  private fresh(e: Event, f: number) { const k = e.type + e.side, was = this.last.get(k) ?? -99; if (Math.abs(f - was) <= 6) return false; this.last.set(k, f); return true; }
  // One step. Returns what can be shown and heard now, or null while the other side is too far behind.
  step(local: number): Event[] | null {
    this.fix(); this.at++; const gap = (this.frame - this.seen - this.ahead) / 2; let out: Event[] | null = null;
    if (this.done) out = [];
    else if (this.frame - this.known > MAX) this.waiting++;
    else if (gap > 1 && this.at - this.rest > 10) { this.rest = this.at; this.skipped++; out = []; } // the one in front waits a little
    else { this.mine[this.frame + DELAY] = local & KEYS; out = this.play(this.frame).filter(e => !SURE.has(e.type) && this.fresh(e, this.frame)); this.frame++; }
    this.send(); if (!out) return null; const l = this.late; this.late = []; return [...this.settle(), ...l, ...out];
  }
  private settle(): Event[] {
    const sure = Math.min(this.known, this.frame - 1), out: Event[] = []; while (this.told < sure) { const l = this.made[++this.told] ?? []; delete this.made[this.told - KEPT]; for (const e of l) if (SURE.has(e.type)) { out.push(e); if (e.type === 'end') this.done = true; } }
    // Now and then both sides compare the same step. The host is right.
    const at = Math.floor(sure / EVERY) * EVERY; if (at > this.checked && this.photos[at]) { this.checked = at; const k = mark(this.photos[at]); if (this.host) this.wire.safe(JSON.stringify([2, at, k])); else this.compare(at, k, false); } return out;
  }
  private compare(at: number, k: number, from: boolean) { const key = from ? -at : at, was = this.marks.get(-key); if (was === undefined) { this.marks.set(key, k); return; } this.marks.delete(-key); if (was !== k && this.at - this.asked > 90) { this.asked = this.at; this.wire.safe('[3]'); } }
  private seen = 0;
  send() { const from = Math.max(0, this.acked + 1), top = this.mine.length; this.wire.fast(JSON.stringify([1, from, this.mine.slice(from, Math.min(top, from + 60)), this.known, this.frame, this.frame - this.seen])); }
  hear(text: string) {
    const d = JSON.parse(text); if (!Array.isArray(d)) return;
    if (d[0] === 1) {
      const [, from, list, ack, frame, ahead] = d; if (![from, ack, frame, ahead].every(Number.isInteger) || !Array.isArray(list) || list.length > 60 || from < 0) return;
      list.forEach((v: number, i: number) => { const f = from + i; if (this.theirs[f] !== undefined || !Number.isInteger(v) || f > this.frame + 200) return; this.theirs[f] = v & KEYS; if (f < this.frame && this.used[f] !== this.theirs[f]) this.wrong = Math.min(this.wrong, f); });
      while (this.theirs[this.known + 1] !== undefined) this.known++; this.acked = Math.max(this.acked, Math.min(ack, this.mine.length - 1)); if (frame >= this.seen) { this.seen = frame; this.ahead = ahead; }
    } else if (d[0] === 2 && !this.host && Number.isInteger(d[1])) this.compare(d[1], d[2], true);
    else if (d[0] === 3 && this.host) { this.fix(); const f = Math.min(this.known, this.frame - 1); if (this.photos[f]) this.wire.safe(JSON.stringify([4, f, pack(this.photos[f])])); }
    else if (d[0] === 4 && !this.host && Number.isInteger(d[1]) && d[1] >= 0) {
      const f = d[1], shot = unpack(this.m, d[2]); this.repaired++; if (f < this.frame - KEPT) return; this.marks.clear();
      if (f >= this.frame) { for (let i = this.frame; i <= f + DELAY; i++) this.mine[i] ??= 0; restore(this.m, shot); this.told = Math.max(this.told, f - 1); this.frame = f; } else { restore(this.m, shot); const end = this.frame; for (let i = f; i < end; i++) this.play(i); this.wrong = Infinity; }
    }
  }
}
