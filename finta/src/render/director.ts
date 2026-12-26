// Turns events of the match into cues for the two athletes. Shared by the stage and by the motion tests.
import { GOAL, SIDES, W, other, type Side } from '../sim/field.ts';
import { SHOTS } from '../sim/powers.ts';
import type { Event, Match } from '../sim/match.ts';
import type { Animator, State } from './animator.ts';

const KIND: Record<string, string> = { low: 'chute_rasteiro', high: 'chute_alto', first: 'chute_primeira', air: 'chute_ar', run: 'chute_corrida', power: 'chute_poder' };
export class Director {
  private boast: Record<Side, number> = { player: 0, bot: 0 };
  hear(list: Event[], m: Match, cast: Record<Side, Animator>) {
    for (const e of list) {
      const s = e.side, c = s && m[s], a = s && cast[s];
      if (e.type === 'clash') { for (const k of SIDES) cast[k].cue('desequilibrio'); continue; }
      if (e.type === 'post') { const k = m.powers.last?.side; if (k && m.powers.tick - m.powers.last!.tick < 70) cast[k].cue('quase'); continue; }
      if (!s || !c || !a) continue;
      if (e.type === 'swing') a.kickStyle(m.powers.buffs[s] && SHOTS.includes(m.powers.buffs[s]!.type) ? 'chute_poder' : !c.isGrounded ? 'chute_ar' : Math.abs(c.vx) > 3 ? 'chute_corrida' : 'chute');
      if (e.type === 'hit') a.kickStyle(KIND[m.powers.flight?.side === s ? 'power' : e.what ?? ''] ?? (!c.isGrounded ? 'chute_ar' : Math.abs(c.vx) > 3 ? 'chute_corrida' : 'chute'));
      if (e.type === 'header' && !c.frame && !c.nod) a.cue(c.isGrounded ? 'cabeca_pe' : 'cabeca_ar'); if (e.type === 'bonk') a.cue('sofrer');
      if (e.type === 'body' && e.force > .5 && !c.frame && !c.nod) a.cue((s === 'player' ? c.x + c.width / 2 < GOAL + 90 : c.x + c.width / 2 > W - GOAL - 90) ? 'defesa' : 'bloqueio');
      if (e.type === 'power') { a.cue(SHOTS.includes(e.what ?? '') ? 'pegar' : 'ativar'); }
      if (e.type === 'suffer') a.cue('sofrer'); if (e.type === 'slip') a.cue('escorregao');
      if ((e.type === 'hit' || e.type === 'testada') && m.powers.flight?.side === s) { const o = m[other(s)]; if (Math.abs(o.x - c.x) < 260) cast[other(s)].cue('sofrer'); }
    }
    for (const s of SIDES) {
      const c = m[s]; if (c.isKicking && !c.hit && c.frame === 9) cast[s].kickStyle('chute_vazio');
      const quiet = m.phase === 'play' && !c.vx && c.isGrounded && !c.isKicking && m.score[s] > m.score[other(s)]; this.boast[s] = quiet ? this.boast[s] + 1 : 0; if (this.boast[s] === 260) { cast[s].cue('provocando'); this.boast[s] = -500; }
    }
  }
  // Extra facts the drawing needs from the match.
  facts(m: Match, s: Side): Pick<State, 'ground' | 'edge'> & { push: number; tired: number; ended: 'win' | 'loss' | 'tie' | null } {
    const c = m[s], o = m[other(s)], p = c.platform, mid = c.x + c.width / 2, gap = Math.abs(o.x - c.x) - (c.width - 2 * m.body.side), r = m.phase === 'over' ? m.result : null;
    return { ground: p ? p.x : 0, edge: p && c.isGrounded ? +(mid < p.x + 9 || mid > p.x + p.width - 9) : 0, push: +(!m.rules.solo && m.live && gap < 2.5 && Math.abs(o.y - c.y) < 60 && c.isGrounded && (c.vx !== 0 || o.vx !== 0)), tired: +(m.live && m.timer <= 15 && m.rules.time >= 60), ended: r && (s === 'player' ? r : r === 'win' ? 'loss' : r === 'loss' ? 'win' : 'tie') };
  }
}
