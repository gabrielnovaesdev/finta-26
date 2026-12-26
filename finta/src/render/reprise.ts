// The replay of a goal. Each step leaves a light picture of the match; nothing is simulated again.
import type { Event, Match } from '../sim/match.ts';
export interface Frame { m: Match; events: Event[] }
const copy = <T extends object>(o: T | null | undefined) => o ? { ...o } : null;
// A picture answers every question the drawing asks, and falls back to the live match for what never changes.
export function picture(m: Match): Match {
  const P = m.powers, side = <T extends object>(o: any): any => ({ player: copy(o.player as T) ?? undefined, bot: copy(o.bot as T) ?? undefined });
  const powers = Object.assign(Object.create(P), { tick: P.tick, item: copy(P.item), last: copy(P.last), flight: copy(P.flight), owner: P.owner, freeze: P.freeze, buffs: side(P.buffs), bars: { ...P.bars } });
  return Object.assign(Object.create(m), { now: m.now, phase: m.phase, wait: m.wait, clock: m.clock, timer: m.timer, score: { ...m.score }, ball: { ...m.ball }, extra: copy(m.extra), player: { ...m.player, impact: copy(m.player.impact) }, bot: { ...m.bot, impact: copy(m.bot.impact) }, platforms: m.platforms.map(p => ({ ...p })), wave: { ...m.wave }, events: [], powers });
}
export class Reel {
  private list: Frame[] = []; private goal = -1;
  add(m: Match, events: Event[]) { this.list.push({ m: picture(m), events }); if (events.some(e => e.type === 'goal')) this.goal = this.list.length - 1; if (this.list.length > 190) { this.list.shift(); this.goal--; } }
  clear() { this.list = []; this.goal = -1; }
  cut(before = 82, after = 26): Frame[] { return this.goal < 24 ? [] : this.list.slice(Math.max(0, this.goal - before), this.goal + after); }
}
