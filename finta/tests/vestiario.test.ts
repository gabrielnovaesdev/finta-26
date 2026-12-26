// Wardrobe: the 136 old pieces keep name and number, every piece has a shape and a way to open, and no look is too heavy.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ALL_ITEMS, CATEGORIES, COUNTS, HAIRS, HATS, LUA, SETS, backOf, ballOf, bootOf, gearOf, goalOf, partyOf, shirtOf, shortsOf, sockOf, swatch, trailOf } from '../src/data/wardrobe.ts';
import { BASE, DEUS, type Look } from '../src/data/kit.ts';
import { PARTIES } from '../src/render/clips.ts';
import { fresh, store } from '../src/meta/save.ts';
import { allowed, decode, encode, owns, shuffle, way, buy } from '../src/meta/closet.ts';

// Meshes and their triangles, read from the header of each model file.
const meshes: Record<string, number> = {}; for (const f of ['atleta', 'cabelos', 'cabeca', 'roupas', 'costas']) { const b = readFileSync(new URL(`../public/assets/${f}.glb`, import.meta.url)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); for (const n of g.nodes) if (n.mesh !== undefined) meshes[n.name] = g.meshes[n.mesh].primitives.reduce((t: number, p: any) => t + g.accessors[p.indices].count / 3, 0); }
const parts = (l: Look) => { const out = ['rosto', 'bracoL', 'bracoR', 'coxaL', 'coxaR', 'short', 'meiaL', 'meiaR', 'chuteiraL', 'chuteiraR', 'solaL', 'solaR', 'cadarcoL', 'cadarcoR'], cut = shirtOf(l).cut, s = cut === 'v' ? '' : '_' + cut; out.push('camisa' + s, 'gola' + s); if (cut === 'regata') out.push('ombros'); if (HAIRS[l.hair]) out.push('cabelo_' + HAIRS[l.hair]); if (l.hat) out.push(HATS[l.hat].model); if (l.gear) out.push(gearOf(Number(l.gear))!.model + 'L', gearOf(Number(l.gear))!.model + 'R'); if (l.back) out.push('costas_' + backOf(Number(l.back))!.model); return out; };

test('as 136 peças antigas seguem com o mesmo nome e número', () => {
  const src = readFileSync(new URL('../../Finta 26/wardrobe.js', import.meta.url), 'utf8'); let n = 0;
  for (const m of src.matchAll(/\['(\w+)','[^']+','([^']+)'\]/g)) { const c = CATEGORIES.find(c => c.id === m[1])!, names = m[2].split('|'); assert.equal(names.length, COUNTS[m[1]]); names.forEach((name, i) => { assert.equal(c.items.find(x => x.n === i + 1)?.name, name, m[1] + (i + 1)); n++; }); } assert.equal(n, 136);
});
test('toda peça tem desenho, amostra, molde no arquivo e um jeito de abrir', () => {
  store.data = fresh(); const seen = new Set<string>();
  for (const it of ALL_ITEMS) { const k = it.cat + it.n; assert(!seen.has(k), k); seen.add(k); const look = { ...BASE, [it.cat]: it.n } as Look; assert.equal(swatch(it, look).filter(Boolean).length, 2, k); for (const p of parts(look)) assert(meshes[p], k + ' sem molde ' + p); const w = way(it); assert(w.open || w.text, k); if (it.set) assert(SETS[it.set]); }
  assert.equal(CATEGORIES.find(c => c.id === 'party')!.items.length, PARTIES.length); for (const c of CATEGORIES.find(c => c.id === 'party')!.items) assert(PARTIES.some(p => p.id === partyOf({ ...BASE, party: c.n } as Look)));
  for (let i = 0; i < 45; i++) { shortsOf({ ...BASE, shorts: i % 27 } as Look); sockOf({ ...BASE, socks: i % 14 } as Look); bootOf(i % 29); ballOf(i); trailOf(i); goalOf(i); }
  const free = ALL_ITEMS.filter(i => i.how === 'inicio').length; console.log(`  ${ALL_ITEMS.length} peças em ${CATEGORIES.length} categorias, ${free} abertas no começo`); assert(free >= 30 && free <= 45);
});
test('visual codificado volta igual e código estranho não entra', () => {
  for (let i = 0; i < 200; i++) { const l = { ...BASE, ...shuffle(true), crest: '2,4,#112233,#ffffff', own: 'polo,ondas,#aabbcc,#112233,#445566' } as Look, back = decode(encode(l))!; for (const c of CATEGORIES) assert.equal(back[c.id], Number(l[c.id] ?? 0), c.id); assert.equal(back.crest, l.crest); assert.equal(back.own, l.own); assert.equal(back.hairColor, l.hairColor); }
  for (const bad of ['', 'abc', 'F26-1.2~a~b~c~d', 'F26-' + 'zz.'.repeat(30)]) assert.equal(decode(bad), null);
});
test('peça fechada não entra por código, e a compra cobra uma vez', () => {
  store.data = fresh(); const l = allowed({ ...DEUS, back: 9 }); assert.notEqual(l.hat, DEUS.hat); assert.equal(l.back, 0); const it = ALL_ITEMS.find(i => i.how === 'loja' && i.grade === 3)!; assert.equal(buy(it), false); store.data.coins = 400; assert.equal(buy(it), true); assert.equal(store.data.coins, 50); assert(owns(it.cat, it.n)); assert.equal(buy(it), false); assert.equal(store.data.coins, 50);
});
test('200 visuais sorteados, DEUS Solar e Lunar: atleta vestido até 115 mil triângulos', () => {
  let top = 0; const count = (l: Look) => parts(l).reduce((n, p) => n + meshes[p], 0); for (let i = 0; i < 200; i++) top = Math.max(top, count({ ...BASE, ...shuffle(true) } as Look)); const sol = count({ ...BASE, ...DEUS }), lua = count({ ...BASE, ...LUA } as Look); console.log(`  mais pesado ${top}, Solar ${sol}, Lunar ${lua}`); assert(Math.max(sol, lua) < 115000); assert(top < 115000);
});
