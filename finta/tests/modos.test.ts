// Achievements, album, modes, variations, two people. Nothing here depends on luck: each thing is caused on purpose.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, type Setup } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { RIVALS, WAYS } from '../src/data/rivals.ts';
import { FAMILIES, FEATS } from '../src/data/conquistas.ts';
import { PAGES, STICKERS } from '../src/data/figurinhas.ts';
import { MODS, clash } from '../src/data/variacoes.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { ALL_ITEMS } from '../src/data/wardrobe.ts';
import { Diary } from '../src/meta/diary.ts';
import { close } from '../src/meta/feats.ts';
import { dailyDone, dailyOf, dayOf, settleDaily, weekOf, weekly } from '../src/meta/daily.ts';
import { ENERGY, Endure, Streak, TIME } from '../src/meta/survival.ts';
import { settle } from '../src/meta/reward.ts';
import { fresh, store } from '../src/meta/save.ts';
import * as cup from '../src/meta/cup.ts';
import { input } from '../src/input/input.ts';
import { HOLD, JUMP, KICK, LEFT, RIGHT } from '../src/sim/match.ts';
import { setup } from './util.ts';

const reset = () => { store.open(null); store.data = fresh(); return store.data; };
const played = (s: Setup, bot = { ...LEVELS.pro, ...WAYS.alto }, cap = 9000) => { const m = build(s), note = new Diary(); new Rival(bot, s.seed + 5).join(m, 'player'); for (let i = 0; i < cap && m.phase !== 'over'; i++) note.see(m, m.step({})); return { m, note }; };

test('54 conquistas em 9 famílias, 60 figurinhas em 10 páginas, toda peça de feito tem dono', () => {
  assert.equal(FEATS.length, 54); assert.equal(FAMILIES.length, 9); assert.equal(new Set(FEATS.map(f => f.id)).size, 54); for (const f of FAMILIES) assert.equal(FEATS.filter(x => x.family === f).length, 6);
  assert.equal(STICKERS.length, 60); assert.equal(new Set(STICKERS.map(s => s.id)).size, 60); PAGES.forEach((_, i) => assert(STICKERS.some(s => s.page === i)));
  const given = FEATS.flatMap(f => f.piece ?? []), want = ALL_ITEMS.filter(i => i.how === 'feito').map(i => i.cat + ':' + i.n); assert.deepEqual([...given].sort(), [...want].sort());
});
test('prêmio de conquista e de página sai uma vez só', () => { const d = reset(); d.count.goals = 1; const a = close(); assert.equal(a.coins, 40); assert.equal(close().coins, 0); assert.equal(d.coins >= 40, true); });
test('variações: cada regra muda o jogo e todas combinam sem travar', () => {
  assert.equal(MODS.length, 8); const over = (mods: string[], seed = 3) => { const r = played(setup({ seed, mods, arena: 'porto' })); assert.equal(r.m.phase, 'over', mods.join()); return r; };
  assert.equal(Math.max(...Object.values(over(['ouro']).m.score)), 1); const two = over(['duas']); assert(two.m.extra && Number.isFinite(two.m.extra.x)); assert.equal(over(['gigante']).m.ball.radius, build(setup()).ball.radius * 2); assert.equal(over(['classico']).note.powers.length, 0); { const many = Array.from({ length: 12 }, (_, i) => i + 1), n = many.map(s => over(['festa'], s)).reduce((a, r) => a + r.note.powers.length + r.note.theirs, 0); const base = many.map(s => over([], s)).reduce((a, r) => a + r.note.powers.length + r.note.theirs, 0); console.log('  festa: ' + n + ' poderes em 12 partidas, comum: ' + base); assert(n >= 36 && n > base * 2.5); } assert(over(['lua']).m.ball.gravity < build(setup()).ball.gravity * .7);
  let undone = 0, bad = 0; for (let i = 0; i < 8; i++) { const m = build(setup({ seed: 50 + i, mods: ['cabeca'] })); new Rival({ ...LEVELS.pro, header: 1 }, i + 9).join(m, 'player'); for (let k = 0; k < 9000 && m.phase !== 'over'; k++) for (const e of m.step({})) { if (e.type === 'anulado') undone++; if (e.type === 'goal' && m.touched?.side === e.side && m.touched.how === 'kick') bad++; } } assert(undone > 0); assert.equal(bad, 0);
  for (let i = 0; i < 30; i++) { const mods = MODS.filter((_, k) => (i * 37 + 11 >> k) & 1).map(m => m.id).filter((id, k, l) => !l.slice(0, k).some(x => clash(x, id))); const { m } = over(mods, 60 + i); for (const b of [m.ball, m.extra]) if (b) assert(b.y <= 541 && b.x > 0 && b.x < 1120); }
});
test('desafio do dia: igual para todos, sempre vencível, e virar o dia não quebra', () => {
  const day = 20800, kinds = new Set<string>(); for (let i = 0; i < 60; i++) { const a = dailyOf(day + i); assert.deepEqual(a, dailyOf(day + i)); kinds.add(a.start ? a.title : a.goal ? 'meta' : 'variacao'); assert(RIVALS.some(r => r.id === a.rival) && ARENAS.some(x => x.id === a.arena)); } assert.equal(kinds.size, 5);
  const wins = Array.from({ length: 12 }, (_, i) => { const x = dailyOf(day + i); for (let t = 1; t <= 60; t++) { const { note } = played(setup({ mode: 'daily', seed: t * 17, rival: x.rival, level: x.level, arena: x.arena, time: x.time, goals: x.goals, mods: x.mods, start: x.start, day: x.day }), { ...LEVELS.pro, ...[WAYS.alto, WAYS.espera, { ...WAYS.pressiona, header: 1 }][t % 3] }); reset(); if (settleDaily(x.day, note)) return t; } return 0; }); assert(wins.every(Boolean), wins.join()); console.log('  tentativas do jogador automático por dia: ' + wins.join(' '));
  const d = reset(), x = dailyOf(day), note = new Diary(); note.result = 'win'; if (x.goal) note.mine; const c0 = d.coins; const ok = settleDaily(day, note); if (ok) { assert.equal(d.daily.day, day); assert.equal(d.coins, c0 + 40); settleDaily(day, note); assert.equal(d.coins, c0 + 40); assert(dailyDone(day)); assert(!dailyDone(day + 1)); } // begun yesterday, ended today: counts for yesterday and today stays open
  const noon = new Date(2026, 11, 26, 23, 59), next = new Date(2026, 11, 27, 0, 1); assert.equal(dayOf(next), dayOf(noon) + 1); assert.equal(weekOf(dayOf(new Date(2026, 11, 27))) + 1, weekOf(dayOf(new Date(2026, 11, 28)))); // weeks begin on Monday
  assert.deepEqual(weekly(2900), weekly(2900)); assert.equal(new Set(weekly(2900).rivals).size, 4); assert.equal(new Set(Array.from({ length: 8 }, (_, i) => weekly(2900 + i).mod)).size, 8);
});
test('copa da semana: paga uma vez por semana', () => { const d = reset(), w = weekly(2901); for (const again of [0, 1]) { d.cup = { ...cup.create('easy', w.seed, w.rivals), week: w.week, mod: w.mod } as any; for (let i = 0; i < 4; i++) { const s = setup({ mode: 'cup', rival: w.rivals[i], level: 'easy', seed: i + 1 }), r = played(s); r.m.score.player = 5; r.m.score.bot = 0; (r.note as any).result = 'win'; settle(s, r.m, r.note); } assert.equal(d.count.copaSemana, 1, 'volta ' + again); d.cup = null; } });
test('sobrevivência: energia, passagem e fim', () => {
  const run = new Streak(5), seen: string[] = []; let n = 0; while (!run.over && n++ < 80) { seen.push(run.rival); const m = build(setup({ mode: 'survival', rival: run.rival, level: run.level, time: TIME, goals: 99, seed: n, arena: 'luzes' })); m.scenario = new Endure(run); new Rival({ ...LEVELS.pro, ...WAYS.alto }, n).join(m, 'player'); let i = 0; for (; i < 9000 && m.phase !== 'over'; i++) m.step({}); assert.equal(m.phase, 'over'); assert(m.score.player <= 2); run.settle(m); assert(run.energy <= ENERGY); }
  assert(run.over); assert(run.beaten >= 1); console.log('  jogador automático passou por ' + run.beaten + ' rivais');
});
test('dois controles ao mesmo tempo, e um controle só fica com a visita', () => {
  const pad = (o: { x?: number; b?: number[] }) => ({ connected: true, axes: [o.x ?? 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!o.b?.includes(i) })) }); let pads: any[] = []; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true }); reset(); input.playing = input.versus = true;
  pads = [pad({ x: 1, b: [2] }), pad({ x: -1, b: [0] })]; input.poll(0); assert.equal(input.take(0), RIGHT | KICK); assert.equal(input.take(1), LEFT | HOLD | JUMP); assert.equal(input.take(0), RIGHT); input.poll(16); assert.equal(input.take(1), LEFT | HOLD);
  input.clear(); pads = [pad({ x: 1, b: [2] })]; input.poll(32); input.poll(48); assert.equal(input.take(0), 0); assert.equal(input.take(1) & RIGHT, RIGHT);
  input.versus = false; input.poll(64); assert.equal(input.take(0) & RIGHT, RIGHT); input.playing = false;
});
