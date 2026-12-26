// Each rival against someone who follows the tip and against someone who does the opposite.
// node tools/rivais.ts 200 [id,id]   |   the last column is the gain of playing the right way.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { Rival } from '../src/ai/brain.ts';
import { build } from '../src/ai/build.ts';
import { LEVELS } from '../src/data/levels.ts';
import { ALL_RIVALS, WAYS, rivalOf, type Way } from '../src/data/rivals.ts';
import { CLASSIC } from '../src/data/powers.ts';
import { BASE } from '../src/data/kit.ts';

export function meet(id: string, way: Way | '', from: number, n: number) {
  let win = 0, goals = 0, taken = 0, turned = 0; const r = rivalOf(id);
  for (let i = from; i < from + n; i++) {
    const m = build({ mode: 'free', seed: i * 7919 + 13, arena: r.arena, level: 'normal', rival: id, time: 60, goals: 5, deck: CLASSIC, rules: { count: 1 }, me: { name: 'A', look: BASE }, foe: { name: 'B', look: BASE } });
    new Rival({ ...LEVELS.normal, ...(way ? WAYS[way] : {}) }, i * 31 + 7).join(m, 'player'); let t = false;
    for (let k = 0; k < 9000 && m.phase !== 'over'; k++) { const e = m.step({}); if (!t && e.length) t = e.some(x => x.type === 'shift'); }
    win += m.result === 'win' ? 1 : m.result === 'tie' ? .5 : 0; goals += m.score.player; taken += m.score.bot; turned += +t;
  }
  return { win, goals, taken, turned };
}
if (process.argv[2] === 'filho') process.on('message', (j: any) => process.send!({ k: j.k, r: meet(j.id, j.way, j.from, j.n) }));
else if (process.argv[1]?.endsWith('rivais.ts')) {
  const N = Number(process.argv[2] ?? 60), only = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : null, full = process.argv[4] === 'todos', list = ALL_RIVALS.filter(r => !only || only.includes(r.id)), sum = new Map<string, { win: number; goals: number; taken: number; turned: number }>(), t0 = Date.now(), ways = (r: { right: Way; wrong: Way }): Way[] => full ? Object.keys(WAYS) as Way[] : [r.right, r.wrong];
  const jobs = list.flatMap(r => ways(r).flatMap(way => [0, 1].map(h => ({ k: r.id + '|' + way, id: r.id, way, from: h * N / 2, n: N / 2 })))); let left = jobs.length;
  for (let w = 0; w < Math.max(1, availableParallelism() - 2); w++) { const c = fork(process.argv[1], ['filho']), next = () => { const j = jobs.shift(); if (j) c.send(j); else c.disconnect(); }; c.on('message', ({ k, r }: any) => { const s = sum.get(k) ?? { win: 0, goals: 0, taken: 0, turned: 0 }; for (const x of ['win', 'goals', 'taken', 'turned'] as const) s[x] += r[x]; sum.set(k, s); if (!--left) print(); next(); }); next(); }
  const print = () => { let turned = 0; for (const r of list) { const at = (w: string) => sum.get(r.id + '|' + w)!, p = (w: string) => 100 * at(w).win / N; turned = ways(r).reduce((n, w) => n + at(w).turned, 0) / ways(r).length / N; console.log(r.name.padEnd(11), ways(r).map(w => (w === r.right ? '+' : w === r.wrong ? '-' : ' ') + w + ' ' + p(w).toFixed(0).padStart(3) + '%').join('  '), '  ganho', (p(r.right) - p(r.wrong)).toFixed(0).padStart(4), '  gols', (at(r.right).goals / N).toFixed(1), 'a', (at(r.right).taken / N).toFixed(1), r.turn ? ' virada ' + (100 * turned).toFixed(0) + '%' : ''); } console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s'); };
}
