// Tournament of rivals, in separate processes. node tools/torneio.ts niveis 1000   |   node tools/torneio.ts poderes 300
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { Rival } from '../src/ai/brain.ts';
import { build } from '../src/ai/build.ts';
import { LEVELS, LEVEL_IDS, type LevelId } from '../src/data/levels.ts';
import { ALL_POWERS, CLASSIC } from '../src/data/powers.ts';
import { BASE } from '../src/data/kit.ts';

interface Job { kind: string; a: LevelId; b: LevelId; power?: string; from: number; n: number; classic?: boolean; arena?: string }
export function duel(j: Job, seed: number) {
  const flip = seed % 2 === 1; // each side plays half of the matches on each half of the pitch
  const m = build({ mode: 'free', seed: seed * 7919 + 13, arena: j.arena ?? ['luzes', 'porto', 'costa'][seed % 3], level: 'normal', rival: null, time: 60, goals: 5, classic: j.classic, deck: j.power ? [] : CLASSIC, me: { name: 'A', look: BASE }, foe: { name: 'B', look: BASE } });
  const A = flip ? 'bot' : 'player', B = flip ? 'player' : 'bot'; new Rival(LEVELS[j.a], seed * 31 + 7).join(m, A); new Rival(LEVELS[j.b], seed * 17 + 3).join(m, B);
  // Two gifts of the power per match, which is about what a side wins in a real one.
  for (let i = 0; i < 9000 && m.phase !== 'over'; i++) { m.step({}); if (j.power && m.phase === 'play' && (m.clock === 700 || m.clock === 2100)) m.powers.gain(A, j.power); }
  return { d: m.score[A] - m.score[B], goals: m.score[A] + m.score[B] };
}
if (process.argv[2] === 'filho') process.on('message', (j: Job) => { let win = 0, tie = 0, goals = 0; for (let i = j.from; i < j.from + j.n; i++) { const r = duel(j, i); if (r.d > 0) win++; else if (!r.d) tie++; goals += r.goals; } process.send!({ win, tie, goals }); });
else if (process.argv[2]) {
  const [, , kind, count = '1000', only] = process.argv, n = Number(count), rows: { name: string; job: Omit<Job, 'from' | 'n'> }[] = kind === 'niveis' ? LEVEL_IDS.map(a => ({ name: a + ' contra normal', job: { kind, a, b: 'normal' as LevelId, classic: only === 'atual' } })) : ALL_POWERS.filter(p => !only || only.split(',').includes(p)).map(p => ({ name: p, job: { kind, a: 'hard', b: 'hard', power: p } }));
  const tasks = rows.flatMap((r, i) => { const size = Math.ceil(n / 4); return Array.from({ length: Math.ceil(n / size) }, (_, k) => ({ i, job: { ...r.job, from: k * size, n: Math.min(size, n - k * size) } })); }), sum = rows.map(() => ({ win: 0, tie: 0, goals: 0 })); const start = Date.now(); let left = tasks.length;
  for (let w = 0; w < Math.min(availableParallelism() - 1, tasks.length); w++) { const c = fork(process.argv[1], ['filho']); let at = -1; const next = () => { const t = tasks.shift(); if (!t) return c.disconnect(); at = t.i; c.send(t.job); }; c.on('message', (r: any) => { for (const k of ['win', 'tie', 'goals'] as const) sum[at][k] += r[k]; if (!--left) { rows.forEach((x, i) => console.log(x.name.padEnd(24), 'vitórias', (100 * (sum[i].win + sum[i].tie / 2) / n).toFixed(1) + '%', 'empates', (100 * sum[i].tie / n).toFixed(0) + '%', 'gols', (sum[i].goals / n).toFixed(1))); console.log(n, 'partidas por linha em', ((Date.now() - start) / 1000).toFixed(0), 's'); } next(); }); next(); }
}
