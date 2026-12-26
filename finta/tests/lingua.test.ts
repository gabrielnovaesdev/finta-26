// Three languages with the same texts and the same blanks to fill.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import en from '../src/data/lingua/en.ts';
import es from '../src/data/lingua/es.ts';
import { holes, texts } from '../tools/textos.ts';
for (const [id, d] of Object.entries({ en, es })) test('idioma ' + id + ': nenhum texto falta e todas as lacunas batem', () => { const all = texts(); assert(all.length > 1200); assert.deepEqual(all.filter(t => !d[t]), []); for (const [k, v] of Object.entries(d)) assert.equal(holes(v), holes(k), k); });
