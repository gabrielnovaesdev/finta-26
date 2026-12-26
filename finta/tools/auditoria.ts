// Plays many matches without a screen and looks for what must never happen: a body inside something, a ball that crosses a player, a ball that stops the game.
// node tools/auditoria.ts [matches per arena]
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { Rival } from '../src/ai/brain.ts';
import { build } from '../src/ai/build.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { BASE } from '../src/data/kit.ts';
import { LEVELS, LEVEL_IDS } from '../src/data/levels.ts';
import { ALL_POWERS } from '../src/data/powers.ts';
import { skull, trunk } from '../src/sim/cabeca.ts';
import { Dice, GOAL, GROUND, SIDES, W, clamp, type Side } from '../src/sim/field.ts';
import type { Char, Match } from '../src/sim/match.ts';

type Tally = Record<string, { n: number; worst: number; where: string }>;
// How deep the ball is inside the torso and head of a body, in pixels.
export function inside(m: Match, c: Char): number {
  if (c.tilt) { const b = m.ball, h = skull(c, m.body), t = trunk(c), ux = t.x1 - t.x0, uy = t.y1 - t.y0, k = clamp(((b.x - t.x0) * ux + (b.y - t.y0) * uy) / (ux * ux + uy * uy || 1)); return b.radius + Math.max(m.body.headR * c.size - Math.hypot(b.x - h.x, b.y - h.y), 10 * c.size - Math.hypot(b.x - t.x0 - ux * k, b.y - t.y0 - uy * k)); }
  const b = m.ball, S = c.size, B = m.body, cx = c.x + c.width / 2, head = b.radius + B.headR * S - Math.hypot(b.x - cx, b.y - c.y - B.headY * S);
  const x = clamp(b.x, cx - B.torsoHalf * S, cx + B.torsoHalf * S), y = clamp(b.y, c.y + B.torsoTop * S, c.y + c.height - 1); return Math.max(head, b.radius - Math.hypot(b.x - x, b.y - y));
}
// How deep a body is inside the bar and net on top of a goal.
export function inBar(m: Match, c: Char): number {
  const cx = c.x + c.width / 2, d = Math.min(cx, W - cx), top = GROUND - m.powers.bars[cx < W / 2 ? 'player' : 'bot'], half = m.body.headR * c.size; if (d - half >= GOAL) return 0;
  return Math.max(0, Math.min(top + 4 - c.y, c.y + c.height - top + 4, GOAL - d + half));
}
export function audit(arena: string, from: number, n: number) {
  const out: Tally = {}, add = (k: string, v: number, where: string) => { const t = out[k] ??= { n: 0, worst: 0, where: '' }; t.n++; if (v > t.worst) { t.worst = v; t.where = where; } }; let steps = 0, goals = 0;
  for (let i = from; i < from + n; i++) {
    const wild = i % 3 === 2, m = build({ mode: 'free', seed: i * 7919 + 5, arena, level: 'normal', rival: null, time: 60, goals: 5, deck: ALL_POWERS, me: { name: 'A', look: BASE }, foe: { name: 'B', look: BASE } }), dice = new Dice(i * 31 + 9); let keys = 0, stuck = 0, still = 0, lx = 0, ly = 0;
    new Rival(LEVELS[LEVEL_IDS[i % LEVEL_IDS.length]], i * 17 + 3).join(m, 'bot'); if (!wild) new Rival(LEVELS[LEVEL_IDS[(i >> 2) % LEVEL_IDS.length]], i * 13 + 1).join(m, 'player');
    for (let k = 0; k < 9000 && m.phase !== 'over'; k++) {
      // Someone who mashes the keys finds more holes than a rival that plays well.
      if (wild && k % 9 === 0) { const r = dice.next(); keys = (r < .4 ? 2 : r < .72 ? 1 : 0) | (dice.next() < .35 ? 4 | 16 : 0) | (dice.next() < .4 ? 8 : 0) | (dice.next() < .25 ? 32 : 0); }
      const b0 = { x: m.ball.x, y: m.ball.y }, c0 = SIDES.map(s => m[s].x + m[s].width / 2), froze = m.powers.freeze > 0, list = m.step(wild ? { player: keys } : {}); if (wild) keys &= ~(4 | 8 | 32); steps++; goals += list.filter(e => e.type === 'goal').length; if (m.phase !== 'play' || froze) continue;
      const b = m.ball, at = `${arena} semente ${i} passo ${k}`, met = list.some(e => ['hit', 'header', 'body', 'clash', 'shot', 'testada'].includes(e.type)), ghost = m.powers.flight?.type === 'swirl';
      if (![b.x, b.y, b.vx, b.vy, m.player.x, m.bot.x, m.player.y, m.bot.y].every(Number.isFinite)) add('número quebrado', 1, at);
      SIDES.forEach((s: Side, z) => {
        const c = m[s], deep = ghost ? 0 : inside(m, c), bar = inBar(m, c), cx = c.x + c.width / 2;
        if (deep > 3 && !(c.isKicking && c.hit) && !met) add('bola dentro do corpo', deep, at); if (bar > 3) add('corpo dentro da trave', bar, at);
        if (!met && !ghost && !c.tilt && Math.sign(b0.x - c0[z]) !== Math.sign(b.x - cx) && Math.min(b0.y, b.y) > c.y + 6 && Math.max(b0.y, b.y) < c.y + c.height - 2 && Math.abs(b.x - b0.x) < 60) add('bola atravessou o corpo', Math.abs(b.x - b0.x), at);
        for (const p of m.platforms) { const over = Math.min(cx + 14 - p.x, p.x + p.width - cx + 14, c.y + c.height - p.y - 2, p.y + p.height - c.y); if (over > 3) add('corpo dentro da plataforma', over, at); }
        const w = m.powers.buffs[s]; if (w?.type === 'wall' && m.powers.tick > w.start + 24) for (const q of SIDES) { const d = s === 'player' ? m[q].x + m[q].width / 2 : W - m[q].x - m[q].width / 2; if (q !== s && Math.abs(d - 133) < 14) add('corpo dentro da barreira', 24 - Math.abs(d - 133), at); }
      });
      const p = m.player, q = m.bot, ox = Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x) - 2 * m.body.side, oy = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y); if (ox > 3 && oy > 3) add('jogadores um dentro do outro', Math.min(ox, oy), at);
      for (const z of m.platforms) { const x = clamp(b.x, z.x, z.x + z.width), y = clamp(b.y, z.y, z.y + z.height), deep = b.radius - Math.hypot(b.x - x, b.y - y); if (deep > 3 && !ghost) add('bola dentro da plataforma', deep, at); }
      if (b.y + b.radius > GROUND + 1 || b.x < 0 || b.x > W || b.y < 0) add('bola fora do campo', 1, at);
      if (Math.hypot(b.x - lx, b.y - ly) < 18) { if (++still === 300) add('bola parada 5 s', 1, at); } else { still = 0; lx = b.x; ly = b.y; }
      if (list.some(e => e.type === 'body' || e.type === 'header' || e.type === 'clash')) { if (++stuck === 14) add('bola tremendo no corpo', stuck, at); } else if (stuck > 0 && k % 6 === 0) stuck--;
    }
  }
  return { out, steps, goals };
}
if (process.argv[2] === 'filho') process.on('message', (j: any) => process.send!(audit(j.arena, j.from, j.n)));
else if (process.argv[1]?.endsWith('auditoria.ts')) {
  const n = Number(process.argv[2] ?? 60), jobs = ARENAS.flatMap(a => [0, 1].map(k => ({ arena: a.id, from: k * (n >> 1), n: n >> 1 }))), sum: Tally = {}; let left = jobs.length, steps = 0, goals = 0; const matches = jobs.reduce((v, j) => v + j.n, 0), t = Date.now();
  for (let w = 0; w < Math.min(Math.max(1, availableParallelism() - 2), jobs.length); w++) { const c = fork(process.argv[1], ['filho']), next = () => { const j = jobs.shift(); if (j) c.send(j); else c.disconnect(); }; c.on('message', (r: any) => { steps += r.steps; goals += r.goals; for (const [k, v] of Object.entries(r.out as Tally)) { const s = sum[k] ??= { n: 0, worst: 0, where: '' }; s.n += v.n; if (v.worst > s.worst) { s.worst = v.worst; s.where = v.where; } } if (!--left) { console.log(matches, 'partidas,', (goals / matches).toFixed(1), 'gols por partida,', ((Date.now() - t) / 1000).toFixed(0), 's'); for (const [k, v] of Object.entries(sum).sort((a, b) => b[1].n - a[1].n)) console.log(k.padEnd(32), String(v.n).padStart(8), 'passos', (100 * v.n / steps).toFixed(3) + '%', ' pior', v.worst.toFixed(1), ' ', v.where); } next(); }); next(); }
}
