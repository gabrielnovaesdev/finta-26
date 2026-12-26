// The replay of a goal. Each step leaves a light picture of the match; nothing is simulated again.
import type { Side } from '../sim/field.ts';
import type { Event, Match } from '../sim/match.ts';
export interface Frame { m: Match; events: Event[] }
const copy = <T extends object>(o: T | null | undefined) => o ? { ...o } : null;
// A picture answers every question the drawing asks, and falls back to the live match for what never changes.
export function picture(m: Match): Match {
  const P = m.powers, side = <T extends object>(o: any): any => ({ player: copy(o.player as T) ?? undefined, bot: copy(o.bot as T) ?? undefined });
  const powers = Object.assign(Object.create(P), { tick: P.tick, item: copy(P.item), last: copy(P.last), flight: copy(P.flight), owner: P.owner, freeze: P.freeze, buffs: side(P.buffs), bars: { ...P.bars } });
  return Object.assign(Object.create(m), { now: m.now, phase: m.phase, wait: m.wait, clock: m.clock, timer: m.timer, score: { ...m.score }, ball: { ...m.ball }, extra: copy(m.extra), player: { ...m.player, impact: copy(m.player.impact) }, bot: { ...m.bot, impact: copy(m.bot.impact) }, platforms: m.platforms.map(p => ({ ...p })), wave: { ...m.wave }, events: [], powers });
}
// The replay is cut like a broadcast: the touch from the front and close, the flight from the side when it is long, the goal from behind the net, then who scored.
// from and to are pictures of the list; between slow[0] and slow[1] the time almost stops. Two cuts may show the same instant from two places.
export interface Cut { kind: 'chute' | 'voo' | 'gol' | 'festa'; from: number; to: number; side: Side; dir: number; face?: number; slow: [number, number]; speed: number }
const TOUCH = ['hit', 'header', 'testada'];
const touch = (list: Frame[], goal: number): { at: number; side: Side } | null => {
  const who = list[goal].events.find(e => e.type === 'goal')?.side; let any: { at: number; side: Side } | null = null;
  for (let i = goal; i >= 0; i--) for (const e of list[i].events) if (e.side && TOUCH.includes(e.type)) { if (e.side === who) return { at: i, side: e.side }; any ??= { at: i, side: e.side }; }
  return any;
};
export function plan(list: Frame[]): Cut[] {
  let goal = list.length - 1; while (goal >= 0 && !list[goal].events.some(e => e.type === 'goal')) goal--;
  const end = list.length; if (goal < 0) return [{ kind: 'gol', from: 0, to: end, side: 'player', dir: 1, slow: [-1, -1], speed: .5 }];
  const who = list[goal].events.find(e => e.type === 'goal')!.side ?? 'player', dir = list[goal].m.ball.x > 560 ? 1 : -1, hit = touch(list, goal), out: Cut[] = []; let from = Math.max(0, goal - 30);
  if (hit && hit.at >= 8) {
    const to = Math.min(goal, hit.at + 16); out.push({ kind: 'chute', from: Math.max(0, hit.at - 24), to, side: hit.side, dir, face: list[hit.at].m[hit.side].facing, slow: [hit.at - 3, hit.at + 6], speed: .6 }); from = Math.max(from, hit.at - 4);
    if (from - to > 16) out.push({ kind: 'voo', from: to, to: from, side: hit.side, dir, slow: [-1, -1], speed: .85 }); else from = Math.min(from, to);
  }
  const last = Math.min(end, goal + 26); out.push({ kind: 'gol', from, to: last, side: who, dir, slow: [goal - 5, goal + 7], speed: .6 });
  if (end - last > 12) out.push({ kind: 'festa', from: last, to: end, side: who, dir, slow: [-1, -1], speed: .7 });
  return out;
}
export class Reel {
  private list: Frame[] = []; private goal = -1;
  add(m: Match, events: Event[]) { this.list.push({ m: picture(m), events }); if (events.some(e => e.type === 'goal')) this.goal = this.list.length - 1; if (this.list.length > 190) { this.list.shift(); this.goal--; } }
  clear() { this.list = []; this.goal = -1; }
  cut(before = 60, after = 26): Frame[] { if (this.goal < 24) return []; const hit = touch(this.list, this.goal); return this.list.slice(Math.max(0, this.goal - Math.max(before, Math.min(150, hit ? this.goal - hit.at + 26 : 0))), this.goal + after); }
}
