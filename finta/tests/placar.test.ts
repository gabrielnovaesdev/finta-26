// The scoreboard: two sides that can always be told apart, and a clock that fits.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SIDE_COLOR, clockText, dress, rgb, sides, vision } from '../src/data/cores.ts';
import { RIVALS } from '../src/data/rivals.ts';
import { CATEGORIES, teamColours } from '../src/data/wardrobe.ts';
const far = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
test('os dois lados nunca têm a mesma cor, com qualquer camisa contra qualquer rival', () => {
  const mine = CATEGORIES.find(c => c.id === 'clothes')!.items.map(i => teamColours({ clothes: i.n, shorts: 0 } as any)); let n = 0;
  for (const m of [...mine, ['#c8202c', '#c8202c'] as [string, string]]) for (const r of RIVALS) { const c = sides(m, teamColours(r.look as any)); assert(far(c.player, c.bot) > 80, c.player + ' ' + c.bot); assert(/^#[0-9a-f]{6}$/i.test(c.player + '') && /^#[0-9a-f]{6}$/i.test(c.bot)); n++; } assert(n > 500);
});
test('a cor do placar é a cor sobre a cabeça; no alto contraste vale o par próprio', () => {
  const c = dress(sides(['#c8202c', '#ffffff'], ['#c8202c', '#1c3f9c']), false); assert.equal(c.bot, '#1c3f9c'); assert(far(SIDE_COLOR.player, SIDE_COLOR.bot) > 60); vision(true); assert.deepEqual(dress(c, true), { ...SIDE_COLOR }); vision(false);
});
test('relógio: minutos no jogo longo, segundos no curto e no último minuto', () => { assert.equal(clockText(180, 180), '3:00'); assert.equal(clockText(65, 180), '1:05'); assert.equal(clockText(59, 180), '59'); assert.equal(clockText(60, 60), '60'); assert.equal(clockText(90, 90), '90'); });
