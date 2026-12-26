// The league, the arenas made by the player and the pack that the league opens.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { RIVALS, rivalOf } from '../src/data/rivals.ts';
import { ALL_ITEMS } from '../src/data/wardrobe.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { LIMIT, clash, clean, decode, encode, fit, fresh, ruleOf, type Own } from '../src/data/minhas.ts';
import * as liga from '../src/meta/liga.ts';
import { fresh as save, store } from '../src/meta/save.ts';
import { placeOpen, setItems, way } from '../src/meta/closet.ts';
import { rivalOpen } from '../src/meta/economy.ts';
import { Dice, GROUND, W } from '../src/sim/field.ts';
import { setup } from './util.ts';
const known = (id: string) => RIVALS.some(r => r.id === id);
test('liga: turno e returno, cada um contra todos duas vezes', () => { const met: Record<string, number> = {}; for (let n = 0; n < liga.GAMES; n++) { const r = liga.round(n); assert.deepEqual(r.flat().sort(), [0, 1, 2, 3, 4, 5]); for (const [a, b] of r) { const k = [a, b].sort().join(); met[k] = (met[k] ?? 0) + 1; } } assert.equal(Object.keys(met).length, 15); assert.ok(Object.values(met).every(n => n === 2)); });
test('liga: sobe, fica, desce, paga uma vez e guarda a melhor divisão', () => {
  const season = (l: liga.LeagueState, g: [number, number]) => { let pay = 0; while (!liga.over(l)) pay += liga.settle(l, ...g); assert.equal(liga.settle(l, 9, 0), 0); return pay; };
  let l = liga.create(5, RIVALS); assert.equal(l.div, 4); assert.equal(season(l, [5, 0]), 100); for (const d of [3, 2, 1]) { l = liga.create(5 + d, RIVALS, l); assert.equal(l.div, d); assert.ok(season(l, [5, 0]) > 0); } assert.equal(l.titles, 1); l = liga.create(9, RIVALS, l); assert.equal(l.div, 1); assert.equal(season(l, [0, 5]), 0); l = liga.create(10, RIVALS, l); assert.equal(l.div, 2); assert.equal(l.best, 1); assert.equal(l.season, 6);
  const t = liga.table(l); assert.equal(t.length, 6); assert.deepEqual(liga.sound(JSON.parse(JSON.stringify(l)), known), l); for (const bad of [null, {}, { ...l, div: 9 }, { ...l, rivals: ['x'] }, { ...l, games: [[1]] }]) assert.equal(liga.sound(bad, known), null);
});
test('liga: a disputa é aberta e os rivais são dos capítulos da divisão', () => {
  const chapter = (d: number) => { let n = 0; for (let s = 0; s < 40; s++) n += liga.draw(s * 77 + 1, d, RIVALS).reduce((a, id) => a + rivalOf(id).chapter, 0) / 5; return n / 40; }; const c = [4, 3, 2, 1].map(chapter); assert.ok(c[0] < c[1] && c[1] < c[2] && c[2] < c[3], c.join());
  // With five wins, two ties and three losses, which is a good season, most of the time the player goes up; with three wins, rarely.
  const up = (games: [number, number][]) => { let n = 0; for (let s = 0; s < 200; s++) { const l = liga.create(s * 991 + 7, RIVALS); for (const g of games) liga.settle(l, ...g); if (liga.end(l).to < 4 || liga.place(l) <= 2) n++; } return n / 200; }, W1: [number, number] = [3, 1], D: [number, number] = [2, 2], L: [number, number] = [1, 3]; const good = up([W1, W1, D, L, W1, W1, L, D, W1, W1]), poor = up([L, W1, D, L, W1, L, L, D, W1, L]); console.log(`  sobe com 6 vitórias: ${good * 100}%, com 3: ${poor * 100}%`); assert.ok(good > .7 && poor < .35);
});
test('pacote: arena, rival e oito peças abrem com a liga', () => { store.data = save(); const set = setItems('abissal'), at = ARENAS.find(a => a.id === 'abissal')!; assert.equal(set.length, 8); const open = () => set.filter(i => way(i).open).length; assert.equal(open(), 0); assert.ok(!placeOpen(at) && !rivalOpen('abissal')); const l = liga.create(5, RIVALS); store.data.league = l; const seen: number[] = []; for (const best of [3, 2, 1]) { l.best = best; seen.push(open()); } l.titles = 1; seen.push(open()); assert.deepEqual(seen, [2, 4, 6, 8]); assert.ok(placeOpen(at) && rivalOpen('abissal')); store.data = save(); assert.ok(ALL_ITEMS.filter(i => i.set === 'abissal').every(i => way(i).text)); });
const wild = (d: Dice): Own => clean({ name: 'x', base: ARENAS[Math.floor(d.next() * ARENAS.length)].id, floor: ['quadra', 'terra', 'gelo', 'areia', 'metal', 'grama', 'concreto'][Math.floor(d.next() * 7)], air: ['leve', 'normal', 'pesado'][Math.floor(d.next() * 3)], wave: ['', '', 'vento', 'lua'][Math.floor(d.next() * 4)], walls: d.next() < .4, plats: Array.from({ length: Math.floor(d.next() * 4) }, () => ({ x: d.next() * 700 - 50, y: d.next() * 600, w: [100, 140, 200][Math.floor(d.next() * 3)], move: d.next() < .4 })) })!;
test('arena própria: código ida e volta, código estragado e campo espelhado', () => {
  const d = new Dice(3); for (let i = 0; i < 300; i++) { const o = wild(d); assert.deepEqual(decode(encode(o)), o); const p = ruleOf(o).platforms!; for (const a of p) { assert.ok(p.some(b => Math.abs(b.x + b.width - (W - a.x)) < .01 && b.y === a.y), 'tem espelho'); assert.ok((a.minX ?? a.x) >= 100 && (a.maxX ?? a.x + a.width) <= W - 100 && a.y > 200 && a.y <= GROUND - 130); } for (const [k, a] of o.plats.entries()) for (const b of o.plats.slice(k + 1)) assert.ok(!clash(a, b)); }
  for (const bad of ['', 'F26A.', 'F26A.%%%%%%%%', 'F26A.' + btoa('[1,2,3]'), 'F26A.' + btoa('{"__proto__":1}'), encode(fresh()).slice(0, 30)]) assert.equal(decode(bad), null); assert.equal(clean({ ...fresh(), name: '<b>oi</b>' })!.name, 'boib'); assert.equal(fit({ x: 9999, y: -50, w: 7, move: false }).x, W / 2 - 70); assert.ok(LIMIT >= 4);
});
test('arena própria: 40 campos ao acaso dão partida, sem bola presa', () => {
  const d = new Dice(11); let goals = 0, worst = 0; for (let i = 0; i < 40; i++) { const o = wild(d), m = build(setup({ mode: 'lab', arena: o.base, place: o, rival: null, seed: 60 + i })); new Rival(LEVELS.hard, i + 1).join(m, 'player'); new Rival(LEVELS.hard, i + 71).join(m, 'bot'); let still = 0, x = 0, y = 0; for (let k = 0; k < 9000 && m.phase !== 'over'; k++) { m.step({}); if (!m.live) { still = 0; continue; } if (Math.hypot(m.ball.x - x, m.ball.y - y) < 26) still++; else { still = 0; x = m.ball.x; y = m.ball.y; } worst = Math.max(worst, still); } goals += m.score.player + m.score.bot; assert.equal(m.phase, 'over'); }
  console.log(`  ${(goals / 40).toFixed(1)} gols por partida, bola no mesmo lugar por no máximo ${(worst / 60).toFixed(1)} s`); assert.ok(goals / 40 > 1.5 && goals / 40 < 9); assert.ok(worst < 60 * 6, 'bola presa ' + worst);
});
