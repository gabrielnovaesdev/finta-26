// The album: stickers drawn by the game, achievements with their progress and prize, and the numbers of the career.
import { clear, h, icon } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import { bar } from './career.ts';
import { store } from '../meta/save.ts';
import { openCount, titles } from '../meta/closet.ts';
import { FEAT_COINS, PAGE_COINS, close, isDone, value } from '../meta/feats.ts';
import { FAMILIES, FEATS } from '../data/conquistas.ts';
import { PAGES, STICKERS, type Sticker } from '../data/figurinhas.ts';
import { ALL_ITEMS, GEMS, GRADES } from '../data/wardrobe.ts';
import { ARENAS, arenaOf } from '../data/arenas.ts';
import { ALL_RIVALS, rivalOf } from '../data/rivals.ts';
import { POWERS, POWER_TONES } from '../data/powers.ts';

const pictures = new Map<string, HTMLCanvasElement>(); let tab = 'Figurinhas', page = 0, family = FAMILIES[0];
const art = (s: Sticker) => s.kind === 'poder' ? h('div.arte.raio', { style: { '--a': POWER_TONES[s.id.slice(2)][0] } }, icon(POWERS[s.id.slice(2)].icon, 74)) : s.kind === 'feito' ? h('div.arte.selo', null, '★') : h('div.arte');
export const albumScreen = (app: App) => (): View => {
  const d = store.data, fresh = close(); let alive = true, turn = 0; const host = h('div.pilha');
  const paint = async (list: Sticker[], cells: HTMLElement[]) => {
    const mine = ++turn; for (const [i, s] of list.entries()) {
      if (!alive || mine !== turn || !d.album.includes(s.id) || s.kind !== 'rival' && s.kind !== 'arena') continue; const id = s.id.slice(2); let pic = pictures.get(s.id);
      if (!pic) { const r = s.kind === 'rival' ? rivalOf(id) : null; if (r) { const look = app.dressed(id, d.look); await app.stage.ready([look]); if (!alive || mine !== turn) return; app.stage.place(arenaOf(r.arena)); pic = await app.stage.photo({ arena: true, cx: 0, cy: .86, height: 1.12, acts: [{ side: 'bot', look, x: 0, turn: -.3, act: r.boss ? 'festa_estatua' : 'parado', at: 1.2 }] }, 420, 480); } else { app.stage.place(arenaOf(id)); pic = await app.stage.photo({ arena: true, cx: 0, cy: 1.9, height: 5.4, acts: [] }, 420, 480); } pictures.set(s.id, pic); }
      cells[i].querySelector('.arte')!.replaceChildren(pic); await new Promise(r => setTimeout(r, 30));
    }
  };
  const draw = () => {
    const tabs = h('div.fileira.grupos', { role: 'group', label: 'Parte' }, ['Figurinhas', 'Conquistas', 'Números'].map(t => h('button.botao', { 'aria-pressed': String(t === tab), on: () => { tab = t; draw(); } }, t)));
    if (tab === 'Figurinhas') {
      const list = STICKERS.filter(s => s.page === page), cells = list.map(s => { const has = d.album.includes(s.id); return h('div.figura' + (has ? '' : '.vaga') + (page > 7 ? '.menor' : ''), null, has ? art(s) : h('div.arte', null, h('b', null, '?')), h('strong', null, has || s.kind !== 'rival' ? s.name : '???'), has ? null : h('small', null, s.how)); });
      clear(host, tabs, h('div.fileira.abas', { role: 'group', label: 'Página' }, PAGES.map((p, i) => { const all = STICKERS.filter(s => s.page === i), n = all.filter(s => d.album.includes(s.id)).length; return h('button.aba', { 'aria-pressed': String(i === page), on: () => { page = i; draw(); } }, p, h('small', null, n + '/' + all.length)); })), h('div.folha-album', null, cells), h('p.soft', null, T('Página completa vale {n} fichas. O álbum inteiro abre a Avenida do Carnaval.', { n: PAGE_COINS }))); void paint(list, cells);
    } else if (tab === 'Conquistas') {
      turn++; clear(host, tabs, h('div.fileira.abas', { role: 'group', label: 'Família' }, FAMILIES.map(f => h('button.aba', { 'aria-pressed': String(f === family), on: () => { family = f; draw(); } }, f, h('small', null, FEATS.filter(x => x.family === f && isDone(x)).length + '/6')))),
        h('div.grade', null, FEATS.filter(f => f.family === family).map(f => { const it = f.piece ? ALL_ITEMS.find(i => i.cat + ':' + i.n === f.piece) : null, v = isDone(f) ? f.need : value(f); return h('div.opcao' + (isDone(f) ? '.feita' : ''), null, h('strong', null, f.name), h('small', null, f.goal), f.need > 1 ? h('div.meta', null, h('span', null, v + ' / ' + f.need), bar(v, f.need)) : null, h('small.gold', null, T('{n} fichas', { n: FEAT_COINS }), it ? [' + ', h('span', { style: { color: GEMS[it.grade] } }, T(it.name) + ' (' + T(GRADES[it.grade]) + ')')] : null)); })));
    } else {
      turn++; const c = d.count, hours = (c.segundos ?? 0) / 60, rows: [string, string | number][] = [['Partidas', d.matches], ['Vitórias', d.wins], ['Aproveitamento', d.matches ? Math.round(100 * d.wins / d.matches) + '%' : '0%'], ['Maior sequência', d.best], ['Gols feitos', c.goals ?? 0], ['Gols sofridos', c.conceded ?? 0], ['De pé', c['gol:pe'] ?? 0], ['De cabeça', c['gol:cabeca'] ?? 0], ['Defesas na linha', c.defesas ?? 0], ['Cabeceios', c.cabeceios ?? 0], ['Bolas na trave', c.traves ?? 0], ['Poderes', c.powers ?? 0], ['Contratos cumpridos', c.contracts ?? 0], ['Copas', titles()], ['Desafios do dia', d.daily.done], ['Recorde da Sobrevivência', c.sobrevive ?? 0], ['Peças', openCount() + ' / ' + ALL_ITEMS.length], ['Minutos com a bola rolando', Math.round(hours)]];
      const met = ALL_RIVALS.filter(r => c['contra:' + r.id]).map(r => ({ r, n: c['contra:' + r.id], v: c['contra:' + r.id + ':v'] ?? 0 })).sort((a, b) => b.n - a.n), places = ARENAS.map(a => [a.name, c['arena:' + a.id] ?? 0] as const).sort((a, b) => b[1] - a[1]);
      clear(host, tabs, h('dl.numeros', null, rows.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, String(v))))), h('div.colunas', null, met.length ? h('table.tabela.nomes', null, h('tr', null, ['Rival', 'J', 'V'].map(t => h('th', { scope: 'col' }, t))), met.slice(0, 10).map(x => h('tr', null, h('td', null, x.r.name), h('td', null, String(x.n)), h('td', null, String(x.v))))) : null, h('table.tabela.nomes', null, h('tr', null, ['Vitórias por arena', ''].map(t => h('th', { scope: 'col' }, t))), places.map(([n, v]) => h('tr', null, h('td', null, n), h('td', null, String(v)))))));
    }
  };
  draw(); if (fresh.feats.length) app.toast(T('Conquista: {n}', { n: fresh.feats.map(f => T(f.name)).join(', ') }));
  return app.sheet('Álbum do Craque', [host], { wide: true, back: () => { alive = false; app.go(app.hub); }, extra: h('strong.placa', null, T('{a} de {b} figurinhas · {c} de 48 conquistas', { a: d.album.length, b: STICKERS.length, c: Object.keys(d.feats).length })) });
};
