// What goes with the published game: the install sheet, the licences and the reading settings.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SIDE_COLOR, vision } from '../src/data/cores.ts';
test('manifesto aponta para arquivos que existem', () => { const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')); assert.equal(m.start_url, './'); assert.ok(m.icons.some((i: any) => i.purpose === 'maskable')); for (const i of m.icons) assert.ok(existsSync('public/' + i.src), i.src); });
test('páginas só citam arquivos que existem', () => { for (const page of ['index.html', 'sobre.html']) for (const [, f] of readFileSync(page, 'utf8').matchAll(/(?:src|href|poster)="(?!https?:|#|\/|\.\/|classico)([^"]+)"/g)) assert.ok(existsSync('public/' + f), page + ': ' + f); });
test('licenças em dia com o que está instalado', () => { const t = readFileSync('public/licencas.txt', 'utf8'); for (const d of Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)) { const v = JSON.parse(readFileSync(`node_modules/${d}/package.json`, 'utf8')).version; assert.ok(t.includes(`${d} ${v} (`), d + ' ' + v + ': rode node tools/licencas.ts'); } });
test('alto contraste separa os lados também no claro e escuro', () => {
  const lum = (h: string) => { const f = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, n = parseInt(h.slice(1), 16); return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); }, blue = (h: string) => parseInt(h.slice(5), 16);
  vision(true); for (const c of Object.values(SIDE_COLOR)) assert.ok((lum(c) + .05) / (lum('#070c18') + .05) > 7, c); assert.ok(blue(SIDE_COLOR.player) - blue(SIDE_COLOR.bot) > 150); vision(false); assert.equal(SIDE_COLOR.player, '#57e8ff');
});
