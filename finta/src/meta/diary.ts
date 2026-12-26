// What happened in the match, from the side of the player. It only reads events and state, so contracts, challenges,
// achievements and stickers never need code of their own.
import { GOAL, GROUND, W, type Ball } from '../sim/field.ts';
import type { Event, Match } from '../sim/match.ts';

export interface GoalNote { mine: boolean; clock: number; timer: number; how: 'pe' | 'cabeca' | 'corpo' | ''; first: boolean; air: boolean; far: boolean; lob: boolean; power: string; saved: boolean; deck: boolean; score: [number, number]; nod: string }
export class Diary {
  goals: GoalNote[] = []; powers: string[] = []; theirs = 0; saves = 0; fireSaves = 0; headers = 0; headRun = 0; bestHeadRun = 0; posts = 0; decks = 0; jumps = 0; steps = 0; place = 0; hits = 0; swings = 0; stomps = 0; lines = 0; fences = 0; nods = 0; dives = 0; downs = 0; airNods = 0; nodSaves = 0; diveSaves = 0;
  result: 'win' | 'loss' | 'tie' = 'tie'; score: [number, number] = [0, 0]; time = 60; left = 0; hold = 50; streak = 0; bestStreak = 0; down = 0; lateTie = false; mode = ''; arena = ''; rival: string | null = null; level = ''; clean = 0; cleanTime = 0;
  private last: { side: string; how: 'pe' | 'cabeca' | 'corpo'; first: boolean; air: boolean; x: number; power: string; lob: boolean; deck: boolean; nod?: string } | null = null; private savedAt = -9999; private was: Ball | null = null; private fire = false; private shot = '';
  // Would the ball have entered the goal of the player with nobody there?
  private threat(b: Ball, bar: number) { if (b.vx > -3 || b.x > W * .52) return false; let { x, y, vx, vy } = b; for (let i = 0; i < 90 && x > GOAL - 8; i++) { x += vx; vy += b.gravity; y += vy; if (y > GROUND - b.radius) { y = GROUND - b.radius; vy = -Math.abs(vy) * .7; } } return y > GROUND - bar + b.radius; }
  see(m: Match, list: Event[]) {
    const b = m.ball, me = m.player, foe = m.bot;
    if (m.phase === 'play') { this.steps++; this.place += (me.x + me.width / 2) / W; }
    for (const e of list) {
      const mine = e.side === 'player';
      if (e.type === 'jump' && mine) this.jumps++; if (e.type === 'swing' && mine) this.swings++; if (e.type === 'stomp' && mine) this.stomps++; if (e.type === 'shot' && mine) this.shot = e.what ?? '';
      if (e.type === 'power') { if (mine) this.powers.push(e.what!); else this.theirs++; }
      if (e.type === 'hit' || e.type === 'header' || e.type === 'body' || e.type === 'testada') {
        const nod = e.type === 'testada' ? e.what ?? 'pe' : '', headed = !!nod || e.type === 'header';
        const save = mine && !!this.was && this.threat(this.was, m.powers.bars.player); if (save) { this.saves++; this.savedAt = m.now; if (this.fire) this.fireSaves++; if (nod) this.nodSaves++; if (nod.startsWith('peixinho')) this.diveSaves++; }
        this.last = { side: e.side!, how: e.type === 'hit' ? 'pe' : headed ? 'cabeca' : 'corpo', first: e.what === 'first', air: e.type === 'hit' && mine && !me.isGrounded, x: e.x, power: (e.type === 'hit' || nod) && mine ? this.shot || m.powers.flight?.type || '' : '', lob: false, deck: false, nod }; this.shot = '';
        if (mine && e.type === 'hit') this.hits++; if (mine && nod) { this.nods++; if (nod.startsWith('peixinho')) this.dives++; else if (nod.startsWith('ar')) this.airNods++; if (nod.endsWith('_chao')) this.downs++; } if (mine && headed) { this.headers++; this.headRun++; this.bestHeadRun = Math.max(this.bestHeadRun, this.headRun); } else this.headRun = 0;
      }
      if (e.type === 'bounce') this.headRun = 0;
      if (this.last?.side === 'player') { if (e.type === 'post') this.posts++; if (e.type === 'deck') { this.decks++; this.last.deck = true; } if (e.type === 'varal') this.lines++; }
      if (e.type === 'goal') this.mark(e, m);
      if (e.type === 'end') this.close(m);
    }
    // Over the head of the rival after the last touch of the player.
    if (this.last?.side === 'player' && Math.abs(b.x - foe.x - foe.width / 2) < 26 && b.y < foe.y - 4) this.last.lob = true;
    this.was = { ...b }; this.fire = m.powers.flight?.type === 'fire' && m.powers.flight.side === 'bot';
  }
  private mark(e: Event, m: Match) {
    const mine = e.side === 'player', l = this.last?.side === e.side ? this.last : null, s: [number, number] = [m.score.player, m.score.bot];
    this.goals.push({ mine, clock: m.clock, timer: m.timer, how: l?.how ?? '', first: !!l?.first, air: !!l?.air, far: !!l && l.x < W / 2, lob: !!l?.lob, power: l?.power ?? '', saved: mine && m.now - this.savedAt < 300, deck: !!l?.deck, score: s, nod: l?.nod ?? '' });
    this.streak = mine ? this.streak + 1 : 0; this.bestStreak = Math.max(this.bestStreak, this.streak); this.down = Math.max(this.down, s[1] - s[0]); if (s[0] === s[1] && m.timer <= 12) this.lateTie = true; this.last = null; this.was = null;
  }
  private close(m: Match) { const h = m.powers.stats, all = h.player.hold + h.bot.hold; this.result = m.result; this.score = [m.score.player, m.score.bot]; this.time = m.rules.time; this.left = m.timer; this.hold = all ? Math.round(100 * h.player.hold / all) : 50; }
  get mine() { return this.goals.filter(g => g.mine); }
  // Four habits for the rival who copies the player: place, heads, pressure, kicks that meet the ball.
  get habits(): [number, number, number, number] { const n = Math.max(1, this.steps); return [this.place / n, Math.min(1, this.headers / Math.max(1, this.hits + this.headers) * 1.8), Math.min(1, this.jumps / n * 60 * 1.6), Math.min(1, this.hits / Math.max(1, this.swings) * 1.5)]; }
}
