// The small pictures: one sheet per category, made by tools/miniaturas.ts. A piece is shown, not described.
import { h, icon } from './dom.ts';
import { I } from './icones.ts';
import { T } from './text.ts';
import { store } from '../meta/save.ts';
import { GEMS, GRADES, SETS, catOf, type Item } from '../data/wardrobe.ts';
import { KIND_NAMES, finishOf } from '../data/acabamentos.ts';
import { ALL_RIVALS } from '../data/rivals.ts';
import { ARENAS } from '../data/arenas.ts';
const cell = (file: string, i: number, all: number, cols: number, cls: string) => { const rows = Math.ceil(all / cols), x = i % cols, y = Math.floor(i / cols); return h('i.mini' + cls, { 'aria-hidden': 'true', style: { 'background-image': `url("${new URL('mini/' + file + '.webp', document.baseURI).href}")`, 'background-size': `${cols * 100}% ${rows * 100}%`, 'background-position': `${100 * x / (cols - 1)}% ${rows > 1 ? 100 * y / (rows - 1) : 0}%` } }); };
export const mini = (it: Item) => { const l = catOf(it.cat).items; return cell(it.cat, l.findIndex(i => i.n === it.n), l.length, 8, ''); };
export const portrait = (id: string) => cell('rivais', ALL_RIVALS.findIndex(r => r.id === id), ALL_RIVALS.length, 8, '.rosto');
export const picture = (arena: string) => cell('arenas', Math.max(0, ARENAS.findIndex(a => a.id === arena)), ARENAS.length, 4, '.lugar');
// What a rare piece is made of, in one word: Lava viva, Galáxia, Folha de metal.
export const madeOf = (it: Item) => { const f = finishOf(it.cat, it.n), k = (f?.main ?? f?.trim)?.kind; return k ? KIND_NAMES[k] : ''; };
export const about = (it: Item) => [T(GRADES[it.grade]), madeOf(it) && T(madeOf(it)), it.set && T(SETS[it.set].name)].filter(Boolean).join(' · ');
// A piece won or offered: picture on the ground of its rarity, and its name.
export const chip = (it: Item) => h('div.premio-peca.grau' + it.grade, { style: { '--gem': GEMS[it.grade] } }, h('span.vitral', null, mini(it)), h('span', null, h('strong', null, it.name), h('small', null, about(it))));
export const label = (name: string, path: string, text: string, on: () => void, cls = '') => h('button.redondo' + cls, { on, title: T(text), label: text }, icon(path, 22), name ? h('span', null, name) : null);
export const lock = () => icon(I.cadeado, 16);
void store;
