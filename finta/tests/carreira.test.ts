// Career: a whole run by commands, tips that work, goals within reach, old saves in the right place and the rhythm of the prizes.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { ALL_RIVALS, RIVALS, WAYS, bossOf } from '../src/data/rivals.ts';
import { CONTRACTS, GOALS, offers } from '../src/data/goals.ts';
import { ALL_ITEMS, itemOf } from '../src/data/wardrobe.ts';
import { CLASSIC, ALL_POWERS } from '../src/data/powers.ts';
import { STORIES } from '../src/data/historias.ts';
import { Diary } from '../src/meta/diary.ts';
import { nextRival, settle } from '../src/meta/reward.ts';
import { chapterOpen, choices, picksLeft, pool, prizeOf, rivalOpen, starsOf, take, xpOf } from '../src/meta/economy.ts';
import { fresh, levelOf, store } from '../src/meta/save.ts';
import { chapterStars, way } from '../src/meta/closet.ts';
import * as cup from '../src/meta/cup.ts';
import { Store0, migrate, setup } from './util.ts';
import type { Setup } from '../src/ai/build.ts';

const played = (s: Setup, bot = { ...LEVELS.pro, ...WAYS.alto }) => { const m = build(s), note = new Diary(); new Rival(bot, s.seed + 5).join(m, 'player'); for (let i = 0; i < 9000 && m.phase !== 'over'; i++) note.see(m, m.step({})); assert.equal(m.phase, 'over'); return { m, note }; };
const reset = () => { store.open(null); store.data = fresh(); };

test('dados: 24 rivais em 8 capítulos, três por capítulo, tudo o que prometem existe', () => {
  assert.equal(RIVALS.length, 24); for (let c = 1; c <= 8; c++) { const l = RIVALS.filter(r => r.chapter === c); assert.equal(l.length, 3); assert(l[2].boss && l[2].power && l[2].turn && STORIES[c].panels.length === 3); }
  for (const r of ALL_RIVALS) { assert(GOALS[r.goal], r.goal); if (r.gift) assert(itemOf(r.gift.split(':')[0], Number(r.gift.split(':')[1])), r.gift); for (const [k, v] of Object.entries(r.look)) if (typeof v === 'number' && v && k !== 'num') assert(itemOf(k, v) || k === 'build', r.id + ' ' + k + ' ' + v); }
  assert.equal(new Set(RIVALS.map(r => r.goal)).size, 24); assert.equal(CONTRACTS.length, 20); const all = [...CLASSIC, ...RIVALS.flatMap(r => r.power ?? []), 'magnet', 'ice', 'swirl', 'colossus']; assert.deepEqual([...all].sort(), [...ALL_POWERS].sort());
  for (let i = 0; i < 300; i++) { const o = offers(i); assert.equal(new Set(o).size, 3); assert(o.filter(x => GOALS[x].hard).length < 2); } assert.equal(new Set(Array.from({ length: 60 }, (_, i) => offers(i)).flat()).size, 20);
});
test('carreira do zero até ECLIPSE só com comandos', () => {
  reset(); const d = store.data; let n = 0, stories = 0; assert.deepEqual(pool(), CLASSIC); assert(!rivalOpen('nene') && !chapterOpen(2)); const seen = new Set<string>();
  while (!d.stars.eclipse && n++ < 90) { const id = nextRival(), s = setup({ mode: 'career', rival: id, level: 'easy', arena: RIVALS.find(r => r.id === id)!.arena, seed: 900 + n, deck: pool(), contract: offers(d.night)[0] }), { m, note } = played(s), r = settle(s, m, note); seen.add(id); if (r.story) stories++; assert(r.near.length === 3 && r.near.every(x => x.need > 0)); while (picksLeft()) assert(take(choices()[0])); }
  assert.equal(seen.size, 24); assert.equal(stories, 8); assert.equal(pool().filter(p => RIVALS.some(r => r.power === p)).length, 8); for (const r of RIVALS) assert(way(itemOf(r.gift!.split(':')[0], Number(r.gift!.split(':')[1]))!).open, r.id);
  assert(rivalOpen('sombra') && !rivalOpen('luanova')); assert.equal(d.proWins, 0); for (const r of RIVALS) d.stars[r.id] = 7; assert.equal(starsOf(), 72); assert(rivalOpen('luanova')); assert.equal(d.habits.length, 4); assert(d.habits.every(Number.isFinite)); assert.equal(chapterStars(8).have, 9); console.log('  ' + n + ' partidas, nível ' + levelOf(d.xp).level + ', ' + d.coins + ' fichas, ' + ALL_ITEMS.filter(i => way(i).open).length + ' peças');
});
test('todo contrato e todo desafio de rival acontece em jogo', () => {
  const left = new Set(Object.keys(GOALS)), arenas = ['luzes', 'costa', 'porto', 'laje'], bots = [WAYS.alto, WAYS.espera, { ...WAYS.pressiona, header: 1 }, { ...WAYS.baixo, hold: .7 }]; let n = 0;
  for (; n < 260 && left.size; n++) { const { note } = played(setup({ seed: 40 + n * 13, arena: arenas[n % 4], level: n % 3 === 1 ? 'normal' : 'easy', rival: RIVALS[n % 24].id, ...(n % 3 === 2 ? { deck: [] } : {}) }), { ...LEVELS.pro, ...bots[n % 4] }); for (const id of [...left]) if (GOALS[id].done(note)) left.delete(id); }
  console.log('  ' + n + ' partidas'); assert.deepEqual([...left], []);
});
test('a dica de cada rival ajuda: seguir vence mais do que fazer o contrário', { timeout: 240000 }, async () => {
  const out = await new Promise<string>((ok, bad) => execFile(process.execPath, ['tools/rivais.ts', '40'], (e, text) => e ? bad(e) : ok(text))), gains = [...out.matchAll(/^(.+?)\s+\+.*ganho\s+(-?\d+)/gm)].map(m => [m[1], Number(m[2])] as const);
  assert.equal(gains.length, 27); const mean = gains.reduce((n, g) => n + g[1], 0) / 27, against = gains.filter(g => g[1] < -12); console.log('  ganho médio ' + mean.toFixed(1) + ' pontos'); assert(mean > 11, 'ganho médio ' + mean); assert(against.length <= 1, against.join(' '));
});
test('saves do jogo atual entram no capítulo certo', () => {
  const at = (rung: number, proWins = 0) => { store.data = migrate(Store0({ 'finta26-progress': JSON.stringify({ xp: 900, matches: 9, wins: 5, proWins, rung }) }))!; return [1, 2, 3, 4, 5, 6, 7, 8].filter(c => chapterOpen(c)).length; };
  store.open(null); assert.equal(at(0), 1); assert.equal(at(1), 3); assert.equal(at(2), 4); assert.equal(at(3), 5); assert.equal(at(4, 1), 8); assert(rivalOpen('farol') && rivalOpen('eclipse')); assert.equal(nextRival(), 'pipoca'); reset(); assert.equal(nextRival(), 'pipoca'); assert.equal(bossOf(1).id, 'nene');
});
test('ritmo: a tabela de níveis do plano, com folga de 20%', () => {
  const table: Record<number, number> = { 2: 2, 5: 10, 10: 32, 20: 103, 30: 214, 50: 556 }; let seed = 77; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, mean: Record<number, number> = {}; const runs = 60;
  for (let k = 0; k < runs; k++) { let xp = 0, streak = 0, n = 0; const hit = new Set<number>(); while (!hit.has(50)) { n++; const v = r(), result = v < .6 ? 'win' : v < .7 ? 'tie' : 'loss'; streak = result === 'win' ? streak + 1 : 0; xp += xpOf({ result, goals: result === 'win' ? 4 : 2, powers: 1, streak, bonus: r() < .5 ? 60 : 0, level: 'normal' }); const l = levelOf(xp).level; for (const t of Object.keys(table).map(Number)) if (l >= t && !hit.has(t)) { hit.add(t); mean[t] = (mean[t] ?? 0) + n / runs; } } }
  console.log('  ' + Object.entries(mean).map(([l, n]) => l + ': ' + n.toFixed(0)).join(', ')); for (const [l, n] of Object.entries(table)) if (Number(l) >= 5) assert(Math.abs(mean[Number(l)] - n) <= n * .2 + 1, 'nível ' + l + ': ' + mean[Number(l)]);
  for (let l = 2; l <= 50; l++) assert(prizeOf(l).text && prizeOf(l).coins > 0); assert.equal([2, 50].map(l => prizeOf(l).pick).join(), 'false,true');
});
test('copa sorteada: quatro diferentes, chefe no fim, muda com a semente', () => { const s = new Set<string>(); for (let i = 1; i < 60; i++) { const l = cup.draw(i * 977, RIVALS.slice(0, 12)); assert.equal(new Set(l).size, 4); assert(RIVALS.find(r => r.id === l[3])!.boss); s.add(l.join()); } assert(s.size > 25); });
