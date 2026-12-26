// The arena workshop: a scenery, a floor, an air and up to three platforms placed with the finger, the mouse or the arrows.
import { clear, h } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import { store } from '../meta/save.ts';
import { mine } from '../meta/lugar.ts';
import { placeOpen } from '../meta/closet.ts';
import { ARENAS, arenaOf } from '../data/arenas.ts';
import { AIRS, LIMIT, PLATS, WAVES, WIDTHS, clash, clean, decode, encode, fit, fresh, middle, ruleOf, type Own, type Plat } from '../data/minhas.ts';
import { SURFACES } from '../sim/feel.ts';
import { GROUND, W } from '../sim/field.ts';
import { modesScreen } from './modes.ts';
export const share = async (app: App, text: string, ok: string) => { try { await navigator.clipboard.writeText(text); app.toast(T(ok)); } catch { prompt(T('Copie o código:'), text); } };
const keep = (l: Own[]) => { store.data.arenas = l; store.write(); };
const board = (o: Own, plats: HTMLElement[] | null = null) => h('div.quadra', { 'aria-hidden': plats ? undefined : 'true' }, h('i.gol'), h('i.gol.dela'), h('i.chao'), plats ?? (ruleOf(o).platforms ?? []).map(p => h('i.tabua', { style: { left: p.x / W * 100 + '%', top: p.y / GROUND * 86 + '%', width: p.width / W * 100 + '%' } })));
export const arenasScreen = (app: App) => (): View => {
  const list = mine(), again = () => app.go(arenasScreen(app)), code = h('input', { type: 'text', maxlength: '900', placeholder: 'F26A...', label: 'Código da arena' }) as HTMLInputElement;
  const add = () => { const o = decode(code.value); if (!o) { app.toast(T('Este código não serve')); return; } keep([...list, o]); app.toast(T('Arena guardada')); again(); };
  return app.sheet('Minhas arenas', [h('div.pilha', null, list.length ? h('div.grade.arenas', null, list.map((o, i) => h('div.opcao', null, board(o), h('strong', null, o.name), h('small', null, T(arenaOf(o.base).name)), h('div.fileira', null, h('button.botao', { on: () => play(app, o) }, 'Jogar'), h('button.botao', { on: () => app.go(editScreen(app, i)) }, 'Editar'), h('button.botao', { on: () => share(app, encode(o), 'Código copiado') }, 'Copiar código'))))) : h('p', null, 'Escolha um cenário, o piso e o ar, e ponha as plataformas onde quiser. O outro lado do campo é sempre o espelho do seu.'),
    list.length < LIMIT ? h('div.pilha', null, h('div', null, h('button.principal', { on: () => { keep([...list, fresh(list.length + 1)]); app.go(editScreen(app, list.length)); } }, 'Nova arena')), h('label.pilha', null, h('b', null, 'Código de um amigo'), h('div.fileira', null, code, h('button.botao', { on: add }, 'Guardar')))) : h('p.soft', null, T('Cabem {n} arenas. Apague uma para criar outra.', { n: LIMIT })))], { back: () => app.go(modesScreen(app)), wide: true });
};
export const play = (app: App, o: Own) => { const id = app.next().rival; app.play(app.setup('free', id, store.data.settings.level as any, { arena: o.base, place: o })); };
export const editScreen = (app: App, at: number) => (): View => {
  const o = mine()[at] ?? fresh(), host = h('div.colunas'); let on = 0; const save = () => { const l = mine(); l[at] = clean(o)!; keep(l); };
  const free = (p: Plat, i: number) => !o.plats.some((q, k) => k !== i && clash(p, q)), put = (i: number, p: Plat) => { const q = fit(p); if (!free(q, i)) return false; o.plats[i] = q; save(); return true; };
  const spot = (): Plat | null => { for (const y of [330, 240, 400, 290]) for (const x of [260, 150, 380, W / 2 - 50]) { const p = fit({ x, y, w: 100, move: false }); if (free(p, -1)) return p; } return null; };
  const row = (label: string, list: [string, string][], now: string, set: (v: string) => void) => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group', label }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(now === v), on: () => { set(v); save(); draw(); } }, t))));
  const lay = (b: HTMLElement, p: Plat, twin: boolean) => { b.style.left = (twin ? W - p.x - p.w : p.x) / W * 100 + '%'; b.style.top = p.y / GROUND * 86 + '%'; b.style.width = p.w / W * 100 + '%'; };
  function field(): HTMLElement {
    const box = board(o, o.plats.flatMap((p, i) => { const b = h('button.tabua', { 'aria-pressed': String(i === on), label: T('Plataforma {n}', { n: i + 1 }) }), t = h('i.tabua.espelho'); lay(b, p, false); lay(t, p, true); t.hidden = middle(p); b.classList.toggle('anda', p.move);
      b.onclick = () => { if (on !== i) { on = i; draw(); } }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect(), dx = e.clientX - r.left - p.x / W * r.width, dy = e.clientY - r.top - p.y / GROUND * .86 * r.height; let moved = false;
        b.onpointermove = m => { moved = true; if (put(i, { ...o.plats[i], x: (m.clientX - r.left - dx) / r.width * W, y: (m.clientY - r.top - dy) / (r.height * .86) * GROUND })) { lay(b, o.plats[i], false); lay(t, o.plats[i], true); t.hidden = middle(o.plats[i]); } }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; if (moved || on !== i) { on = i; draw(); } }; }; return [t, b]; })); return box;
  }
  const draw = () => {
    on = Math.min(on, o.plats.length - 1); const p = o.plats[on], go = (x: number, y: number, text: string, label: string) => h('button.botao', { label, on: (e: MouseEvent) => { const name = (e.currentTarget as HTMLElement).getAttribute('aria-label'); if (!put(on, { ...p, x: p.x + x, y: p.y + y })) app.toast(T('Aí ela encosta em outra')); draw(); host.querySelector<HTMLElement>(`[aria-label="${name}"]`)?.focus(); } }, text);
    app.stage.place(arenaOf(o.base)); clear(host, h('div.pilha', null, field(), p ? h('div.fileira', { role: 'group', label: T('Plataforma {n}', { n: on + 1 }) }, go(-20, 0, '◀', 'Mover para a esquerda'), go(20, 0, '▶', 'Mover para a direita'), go(0, -10, '▲', 'Subir'), go(0, 10, '▼', 'Descer')) : h('p.soft', null, 'Sem plataformas: campo livre.'),
      p ? h('div.fileira', null, WIDTHS.map((w, i) => h('button.botao', { 'aria-pressed': String(p.w === w), on: () => { if (!put(on, { ...p, w })) app.toast(T('Aí ela encosta em outra')); draw(); } }, ['Curta', 'Média', 'Longa'][i])), h('button.botao', { 'aria-pressed': String(p.move), on: () => { if (!put(on, { ...p, move: !p.move })) app.toast(T('Aí ela encosta em outra')); draw(); } }, 'Anda'), h('button.botao', { on: () => { o.plats.splice(on, 1); save(); draw(); } }, 'Tirar')) : null,
      o.plats.length < PLATS ? h('div', null, h('button.botao', { on: () => { const n = spot(); if (!n) { app.toast(T('Não há espaço para mais uma')); return; } o.plats.push(n); on = o.plats.length - 1; save(); draw(); } }, 'Pôr plataforma')) : null, h('div.fileira', null, h('button.principal', { on: () => play(app, clean(o)!) }, 'Testar'), h('button.elo', { on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; if (b.dataset.sure) { const l = mine(); l.splice(at, 1); keep(l); app.go(arenasScreen(app)); } else { b.dataset.sure = '1'; b.textContent = T('Toque de novo para apagar'); } } }, 'Apagar arena'))),
      h('div.pilha', null, h('label.pilha', null, h('b', null, 'Nome'), h('input', { type: 'text', maxlength: '18', value: o.name, onchange: (e: Event) => { o.name = (e.target as HTMLInputElement).value; Object.assign(o, clean(o)); save(); } })), row('Cenário', ARENAS.filter(a => placeOpen(a) || a.id === o.base).map(a => [a.id, a.name]), o.base, v => { o.base = v; }), row('Piso', Object.values(SURFACES).map(s => [s.id, s.name]), o.floor, v => { o.floor = v; }), row('Ar', AIRS, o.air, v => { o.air = v as Own['air']; }), row('De tempos em tempos', WAVES, o.wave, v => { o.wave = v as Own['wave']; }), row('Paredes', [['', 'Normais'], ['1', 'Devolvem a bola']], o.walls ? '1' : '', v => { o.walls = !!v; })));
  };
  draw(); return app.sheet('Editar arena', [host], { wide: true, back: () => app.go(arenasScreen(app)), shot: { cx: 0, cy: 1.1, height: 3.4, acts: [] } });
};
