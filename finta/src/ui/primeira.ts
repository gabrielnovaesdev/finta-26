// The first minutes: a title with one button, the first match, and only then the craque of the person.
import { clear, h } from './dom.ts';
import { T, language } from './text.ts';
import type { App, View } from './app.ts';
import { store } from '../meta/save.ts';
import { arenaOf } from '../data/arenas.ts';
import { ALL_ITEMS, swatch, type Item } from '../data/wardrobe.ts';
import { way } from '../meta/closet.ts';
import { closetScreen } from './closet.ts';
import type { Shot } from '../render/stage.ts';
export const isNew = () => { const d = store.data; return !d.matches && !d.made && !d.seen.includes('tutorial'); };
export const langRow = (done: () => void) => h('div.fileira.linguas', { role: 'group', label: 'Idioma' }, ([['pt', 'Português'], ['en', 'English'], ['es', 'Español']] as const).map(([id, name]) => h('button.botao', { lang: id, 'aria-pressed': String(store.data.settings.lang === id), on: async () => { await language(id); store.data.settings.lang = id; store.write(); document.documentElement.lang = id === 'pt' ? 'pt-BR' : id; done(); } }, name)));
export const welcome = (app: App) => (): View => {
  const d = store.data; app.stage.place(arenaOf('terrao'));
  return { shot: { cx: 0, cy: .72, height: 2.35, acts: [{ side: 'player', look: d.look, x: -1.32 }, { side: 'bot', look: app.dressed('pipoca', d.look), x: 1.32 }] }, el: h('div.abertura', null, h('img', { src: 'img/finta.svg', alt: '' }), h('h1', null, 'FINTA 26'), h('p', null, 'Futebol de um contra um. Cinco gols vencem.'), h('button.principal', { on: () => first(app) }, 'JOGAR'), h('button.elo', { on: () => { d.seen.push('tutorial'); store.write(); app.go(app.hub); } }, 'Já sei jogar'), langRow(() => app.go(welcome(app)))) };
};
export const first = (app: App) => app.play(app.setup('career', 'pipoca', 'easy', { arena: 'terrao', first: true, rules: { count: 120 } }));
// The craque in a minute: name, number, skin, hair and shirt. The rest waits in the dressing room.
export const createScreen = (app: App, next = () => app.go(app.hub)) => (): View => {
  const d = store.data, host = h('div.pilha'), shot = (): Shot => ({ cx: 0, cy: .72, height: 2.1, shift: -.25, acts: [{ side: 'player', look: { ...d.look, name: d.name, num: d.number }, x: 0 }] }), put = (k: string, v: number) => { d.look = { ...d.look, [k]: v }; store.write(); draw(); app.show(shot()); };
  const ink = (i: Item) => { const [a, b] = swatch(i, d.look); return { '--a': a, '--b': b }; }, free = (cat: string, n: number) => ALL_ITEMS.filter(i => i.cat === cat && way(i).open).slice(0, n);
  const draw = () => { const at = (document.activeElement as HTMLElement)?.dataset.k; clear(host, h('label.linha', null, h('span', null, 'Nome'), h('input', { type: 'text', maxlength: '14', value: d.made || d.name !== 'HERO' ? d.name : '', placeholder: 'HERO', oninput: (e: Event) => { d.name = (e.target as HTMLInputElement).value.trim().slice(0, 14) || 'HERO'; app.show(shot()); } }), h('span')),
    h('label.linha', null, h('span', null, 'Número'), h('input', { type: 'range', min: '1', max: '99', value: String(d.number), oninput: (e: Event) => { d.number = Number((e.target as HTMLInputElement).value); (e.target as HTMLElement).nextElementSibling!.textContent = String(d.number); app.show(shot()); } }), h('output', null, String(d.number))),
    h('b', null, 'Pele'), h('div.fileira.cores', null, free('skin', 9).map(i => h('button.tinta', { 'data-k': 's' + i.n, label: i.name, 'aria-pressed': String(d.look.skin === i.n), style: ink(i), on: () => put('skin', i.n) }))),
    h('b', null, 'Cabelo'), h('div.fileira', null, free('hair', 7).map(i => h('button.botao', { 'data-k': 'h' + i.n, 'aria-pressed': String(d.look.hair === i.n), on: () => put('hair', i.n) }, i.name))), h('b', null, 'Camisa'), h('div.fileira', null, free('clothes', 7).map(i => h('button.botao', { 'data-k': 'c' + i.n, 'aria-pressed': String(d.look.clothes === i.n), on: () => put('clothes', i.n) }, h('i.amostra', { style: ink(i) }), i.name))),
    h('div.acoes', null, h('button.principal', { on: () => { d.made = true; store.write(); next(); } }, 'Pronto'), h('button.botao', { on: () => { d.made = true; store.write(); app.go(closetScreen(app)); } }, 'Vestiário completo'))); if (at) host.querySelector<HTMLElement>('[data-k="' + at + '"]')?.focus(); };
  app.stage.place(arenaOf('terrao')); draw(); return app.sheet('Seu craque', [host], { shot: shot(), back: () => { d.made = true; store.write(); next(); }, extra: h('span.soft', null, T('Mais {n} peças no vestiário', { n: ALL_ITEMS.length })) });
};
