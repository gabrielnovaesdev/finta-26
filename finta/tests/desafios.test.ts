// Every skill can be done with commands only. Two pairs of hands: one that tries kicks at random like a beginner, one that plays.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { SERIES, SKILLS, type Skill } from '../src/data/desafios.ts';
import { SkillRun } from '../src/meta/skills.ts';
import { Dice, GROUND } from '../src/sim/field.ts';
import { HEAD, HOLD, JUMP, KICK, LEFT, Match, RIGHT } from '../src/sim/match.ts';
import { setup } from './util.ts';

export const start = (k: Skill, seed = 1) => { const m = build(setup({ mode: 'skill', seed, rival: k.foe?.rival ?? null, level: k.foe?.level ?? 'normal', arena: k.arena ?? 'luzes', time: 600, goals: 99, deck: [], rules: { count: 1, ...(k.platforms ? { platforms: k.platforms } : {}) } })), run = new SkillRun(m, k); m.scenario = run; return { m, run }; };
// Walks behind the ball and kicks with a random offset, moment and jump; juggles when the task is in the air.
function hands(m: Match, run: SkillRun, d: Dice) {
  let off = 30, jumpAt = 0, kickAt = 0, plan = 0;
  return () => {
    const b = m.ball, p = m.player, mid = p.x + p.width / 2, s = run.stage, walk = (x: number, slack = 5) => Math.abs(x - mid) < slack ? 0 : x > mid ? RIGHT : LEFT;
    if (s.do === 'altinha' || s.do === 'travessia' || (s.do === 'alvos' && s.via === 'cabeca') || (s.do === 'gol' && s.via === 'cabeca')) {
      const go = s.do === 'altinha' ? 0 : 9 + (d.seed % 7), t = Math.max(1, Math.min(60, (p.y - b.y) / Math.max(1, b.vy + 2))), x = b.x + b.vx * Math.min(t, 24) - go, near = p.y - b.y - b.radius;
      if (b.y > p.y + 20) return walk(b.x - 45) | (Math.abs(b.x - mid - 40) < 26 && d.next() < .2 ? KICK : 0); return walk(x, 3) | (p.isGrounded && b.vy > 0 && near < 34 + b.vy * 7 && Math.abs(b.x - mid) < 46 ? JUMP | HOLD : 0) | (p.isGrounded ? 0 : HOLD);
    }
    if (s.do === 'gol' && s.via === 'alto') { const pl = m.platforms[0], top = !!p.platform; if (!top) { const end = pl.x + pl.width, east = mid > pl.x + pl.width / 2, foot = east ? end + 46 : pl.x - 46, on = east ? LEFT : RIGHT; return p.isGrounded ? Math.abs(mid - foot) < 10 ? JUMP | HOLD | on : walk(foot) : HOLD | ((east ? mid > end - 14 : mid < pl.x + 14) ? on : 0); } /* the platform is solid: up by either side */ const f = b.x - mid; return (f > 70 ? RIGHT : f < 0 ? LEFT : 0) | (f > 4 && f < 26 + d.seed % 37 && b.y > p.y + 60 && d.next() < .5 && !p.isKicking ? KICK : 0); }
    if (s.do === 'gol' && s.via && ['testada', 'ar', 'chao', 'peixinho'].includes(s.via)) {
      const gap = b.x - mid, reach = 24 + d.seed % 30, dive = s.via === 'peixinho';
      if (gap < 6) return walk(b.x - 80); if (dive) return RIGHT | (gap < 80 + d.seed % 90 && b.y > p.y + 34 && b.y < p.y + 92 && p.vx > 3 ? HEAD : 0);
      if (s.via === 'chao') return walk(b.x - reach) | (p.isGrounded ? gap < 80 && b.vy > 0 && b.y > p.y - 260 + d.seed % 90 && b.y < p.y - 60 ? JUMP | HOLD : 0 : p.vy > 1 && b.y > p.y - 70 && b.y < p.y + 26 && gap < 70 ? HEAD : 0);
      if (s.via === 'ar') return walk(b.x - reach) | (p.isGrounded ? gap < 80 && b.vy > 0 && b.y > p.y - 190 + d.seed % 80 && b.y < p.y - 40 ? JUMP | HOLD : 0 : HOLD | (b.y > p.y - 80 + d.seed % 50 && b.y < p.y + 20 && gap < 80 ? HEAD : 0));
      return walk(b.x - reach) | (gap < 78 && b.vy > 0 && b.y < p.y + 20 && b.y > p.y - 60 + d.seed % 30 ? HEAD : 0);
    }
    if (plan <= 0) { off = 10 + d.next() * 62; jumpAt = d.next() < .3 ? 4 + d.next() * 14 : 0; kickAt = d.next() < .45 ? d.next() * 20 : 0; plan = 1; }
    const gap = b.x - mid; if (gap < 4) { plan = 0; return walk(b.x - 70) | (p.isGrounded && gap > -60 && b.y > GROUND - 60 && Math.abs(b.vx) < 3 ? JUMP : 0); } if (b.y < p.y - 20 && b.vy < 2) return walk(b.x - 60);
    if (gap > off + 6) return RIGHT | (jumpAt && gap < off + 40 && p.isGrounded ? JUMP : 0); if (kickAt > 0) { kickAt--; return 0; } plan -= .1; return p.isKicking ? 0 : KICK;
  };
}
const solve = (k: Skill) => {
  for (let seed = 1; seed <= 160; seed++) {
    const { m, run } = start(k, seed), d = new Dice(seed * 77), brain = run.stage.do === 'defesa' || !!k.foe; let act = () => 0; if (brain) new Rival({ ...LEVELS.pro, header: 1, hold: k.foe ? .5 : .82 }, seed).join(m, 'player'); else act = hands(m, run, d);
    for (let i = 0; i < k.time * 60 + 400 && !run.fails && !run.done; i++) m.step(brain ? {} : { player: act() }); if (run.done) return { seed, stars: run.stars, t: run.clock / 60 };
  } return null;
};
test('35 desafios em sete séries', () => { assert.equal(SKILLS.length, 35); for (const s of SERIES) assert.equal(SKILLS.filter(k => k.series === s).length, 5); assert.equal(new Set(SKILLS.map(k => k.id)).size, 35); for (const k of SKILLS) assert(k.pace[0] <= k.pace[1] && k.pace[1] < k.time); });
test('todo chute da Muralha entra se ninguém defender', () => { for (const k of SKILLS) { const s = k.stages[0]; if (s.do !== 'defesa') continue; const { m, run } = start(k); m.player.x = 900; for (let i = 0; i < 6000 && !run.fails; i++) { m.player.x = 1000; m.step({}); } assert.equal(run.count, 0, k.id + ': ' + run.count + ' chutes fora'); } });
for (const s of SERIES) test('série ' + s + ' cumprida só com comandos', () => { const out = SKILLS.filter(k => k.series === s).map(k => [k, solve(k)] as const); console.log('  ' + out.map(([k, r]) => k.id + ' ' + (r ? r.t.toFixed(0) + ' s, ' + r.stars + '★, tentativa ' + r.seed : 'NÃO')).join(' | ')); for (const [k, r] of out) assert(r, k.id + ' ' + k.name); });
