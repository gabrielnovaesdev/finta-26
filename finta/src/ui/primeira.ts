// The first minutes: a title with one button, the first match, and only then the craque of the person.
import { clear, h } from './dom.ts';
import { language } from './text.ts';
import type { App, View } from './app.ts';
import { store } from '../meta/save.ts';
import { arenaOf } from '../data/arenas.ts';
import { ALL_ITEMS, swatch, type Item } from '../data/wardrobe.ts';
import { mini } from './mini.ts';
import { LEMA, NOME } from '../data/nome.ts';
import { way } from '../meta/closet.ts';
import { closetScreen } from './closet.ts';
import type { Shot } from '../render/stage.ts';
export const isNew = () => { const d = store.data; return !d.matches && !d.made && !d.seen.includes('tutorial'); };
export const langRow = (done: () => void) => h('div.fileira.linguas', { role: 'group', label: 'Idioma' }, ([['pt', 'Português'], ['en', 'English'], ['es', 'Español']] as const).map(([id, name]) => h('button.botao', { lang: id, 'aria-pressed': String(store.data.settings.lang === id), on: async () => { await language(id); store.data.settings.lang = id; store.write(); document.documentElement.lang = id === 'pt' ? 'pt-BR' : id; done(); } }, name)));
export const welcome = (app: App) => (): View => {
  const d = store.data; app.stage.place(arenaOf('terrao')); setTimeout(() => { if (!app.game) void app.stage.warm(app.setup('career', 'pipoca', 'easy').foe.look); }, 500);
  return { shot: { cx: 0, cy: .70, height: 1.56, shift: -.2, ball: { n: 0, x: .35, y: .118, r: .113, rest: true }, acts: [{ side: 'player', look: d.look, x: 0, turn: -.32, mood: 'confianca' }] }, el: h('div.abertura', null, h('h1.nome-jogo', null, NOME), h('p.lema', null, LEMA), h('button.principal', { on: () => first(app) }, 'JOGAR'), h('button.elo', { on: () => { d.seen.push('tutorial'); store.write(); app.go(app.hub); } }, 'Já sei jogar'), langRow(() => app.go(welcome(app)))) };
};
export const first = (app: App) => { const go = () => { if (!app.game && document.querySelector('.abertura')) app.play(app.setup('career', 'pipoca', 'easy', { arena: 'terrao', first: true, rules: { count: 120 } })); }; document.querySelector('.abertura .principal')?.classList.add('espera'); void Promise.race([app.stage.scout(), new Promise(r => setTimeout(r, 15000))]).then(go); };
// The craque in a minute: name, number, skin, hair and shirt. The rest waits in the dressing room.
export const createScreen = (app: App, next = () => app.go(app.hub)) => (): View => {
  const d = store.data, host = h('div.pilha'), shot = (): Shot => ({ cx: 0, cy: .76, height: 1.72, shift: -.26, acts: [{ side: 'player', look: { ...d.look, name: d.name, num: d.number }, x: 0 }] }), put = (k: string, v: number) => { d.look = { ...d.look, [k]: v }; store.write(); draw(); app.show(shot()); };
  const ink = (i: Item) => { const [a, b] = swatch(i, d.look); return { '--a': a, '--b': b }; }, free = (cat: string, n: number) => ALL_ITEMS.filter(i => i.cat === cat && way(i).open).slice(0, n);
  const draw = () => { const at = (document.activeElement as HTMLElement)?.dataset.k; clear(host, h('label.linha', null, h('span', null, 'Nome'), h('input', { type: 'text', maxlength: '14', value: d.made || d.name !== 'HERO' ? d.name : '', placeholder: 'HERO', oninput: (e: Event) => { d.name = (e.target as HTMLInputElement).value.trim().slice(0, 14) || 'HERO'; app.show(shot()); } }), h('span')),
    h('label.linha', null, h('span', null, 'Número'), h('input', { type: 'range', min: '1', max: '99', value: String(d.number), oninput: (e: Event) => { d.number = Number((e.target as HTMLInputElement).value); (e.target as HTMLElement).nextElementSibling!.textContent = String(d.number); app.show(shot()); } }), h('output', null, String(d.number))),
    h('b', null, 'Pele'), h('div.fileira.cores', null, free('skin', 9).map(i => h('button.tinta', { 'data-k': 's' + i.n, label: i.name, 'aria-pressed': String(d.look.skin === i.n), style: ink(i), on: () => put('skin', i.n) }))),
    h('b', null, 'Cabelo'), h('div.criar', null, free('hair', 7).map(i => h('button.peca.grau0', { 'data-k': 'h' + i.n, label: i.name, 'aria-pressed': String(d.look.hair === i.n), on: () => put('hair', i.n) }, h('span.vitral', null, mini(i))))), h('b', null, 'Camisa'), h('div.criar', null, free('clothes', 7).map(i => h('button.peca.grau0', { 'data-k': 'c' + i.n, label: i.name, 'aria-pressed': String(d.look.clothes === i.n), on: () => put('clothes', i.n) }, h('span.vitral', null, mini(i))))),
    h('div.acoes', null, h('button.principal', { on: () => { d.made = true; store.write(); next(); } }, 'Pronto'), h('button.botao', { on: () => { d.made = true; store.write(); app.go(closetScreen(app)); } }, 'Vestiário completo'))); if (at) host.querySelector<HTMLElement>('[data-k="' + at + '"]')?.focus(); };
  app.stage.place(arenaOf('terrao')); draw(); return app.sheet('Seu craque', [host], { shot: shot(), back: () => { d.made = true; store.write(); next(); } });
};
