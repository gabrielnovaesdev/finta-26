// Laboratory: the real pitch with every knob of the physics, every power and every floor within reach.
import { clear, h, icon } from './dom.ts';
import { T } from './text.ts';
import type { App } from './app.ts';
import { ALL_POWERS, POWERS, POWER_TONES } from '../data/powers.ts';
import { FEEL, KNOBS, SURFACES, type Feel } from '../sim/feel.ts';
import { ARENAS } from '../data/arenas.ts';
import { Rival } from '../ai/brain.ts';
import { LEVELS } from '../data/levels.ts';

const state = { classic: false, feel: {} as Partial<Feel>, surface: 'quadra', arena: 'luzes', rival: false, slow: 1, tab: 'poderes' };
export function openLab(app: App) {
  const start = () => {
    app.play(app.setup('lab', 'farol', 'normal', { rival: null, arena: state.arena, time: 3600, goals: 999, classic: state.classic, feel: state.feel, deck: [], rules: { count: 1, surface: state.surface, solo: !state.rival, powerFirst: 1e9 } }));
    const g = app.game!, m = g.m; g.slow = state.slow; if (state.rival) new Rival(LEVELS.normal, 7).join(m, 'bot'); m.scenario = { step() {}, touch() {}, goal: (q, s) => { q.emit('goal', s, q.ball.x, q.ball.y, 1); q.powers.reset(); q.powers.next = Infinity; q.place(); return true; } };
    const host = h('div.lab'); const draw = () => clear(host,
      h('div.fileira', null, h('button.botao', { on: () => app.go(app.hub) }, 'Sair'), ...([['poderes', 'Poderes'], ['fisica', 'Física'], ['campo', 'Campo']] as const).map(([id, t]) => h('button.botao', { 'aria-selected': String(state.tab === id), on: () => { state.tab = id; draw(); } }, t)), h('button.botao', { on: () => { m.place(); m.powers.reset(); m.powers.next = Infinity; } }, 'Bola no centro')),
      state.tab === 'poderes' ? h('div.poderes', null, ALL_POWERS.map(id => h('button.botao', { title: T(POWERS[id].hint), style: { color: POWER_TONES[id][0] }, on: () => { m.powers.gain('player', id); (document.activeElement as HTMLElement)?.blur(); } }, icon(POWERS[id].icon, 22), POWERS[id].name)))
      : state.tab === 'fisica' ? h('div.pilha', null, h('div.fileira', null, h('button.botao', { 'aria-pressed': String(!state.classic), on: () => { state.classic = false; start(); } }, 'Física nova'), h('button.botao', { 'aria-pressed': String(state.classic), on: () => { state.classic = true; start(); } }, 'Física atual'), h('button.botao', { on: () => { state.feel = {}; start(); } }, 'Voltar ao padrão')),
        state.classic ? h('p.soft', null, 'Esta é a física do jogo publicado, passo a passo.') : h('div.botoes-ajuste', null, KNOBS.map(([k, name, a, b, step]) => { const out = h('output', null, String((state.feel[k] ?? FEEL[k]) as number)); return h('label.linha', null, h('span', null, name), h('input', { type: 'range', min: String(a), max: String(b), step: String(step), value: String(state.feel[k] ?? FEEL[k]), oninput: (e: Event) => { const v = Number((e.target as HTMLInputElement).value); (state.feel as any)[k] = v; (m.feel as any)[k] = v; if (k === 'curve') m.ball.curve = v; out.textContent = String(v); } }), out); })))
      : h('div.pilha', null, h('b', null, 'Piso'), h('div.fileira', null, Object.values(SURFACES).map(s => h('button.botao', { 'aria-pressed': String(state.surface === s.id), on: () => { state.surface = s.id; start(); } }, s.name))), h('b', null, 'Arena'), h('div.fileira', null, ARENAS.map(a => h('button.botao', { 'aria-pressed': String(state.arena === a.id), on: () => { state.arena = a.id; start(); } }, a.name))), h('b', null, 'Rival'), h('div.fileira', null, h('button.botao', { 'aria-pressed': String(!state.rival), on: () => { state.rival = false; start(); } }, 'Campo vazio'), h('button.botao', { 'aria-pressed': String(state.rival), on: () => { state.rival = true; start(); } }, 'Com rival')), h('b', null, 'Tempo'), h('div.fileira', null, ([[1, '100%'], [.5, '50%'], [.2, '20%']] as const).map(([v, t]) => h('button.botao', { 'aria-pressed': String(state.slow === v), on: () => { state.slow = g.slow = v; draw(); } }, t)))));
    draw(); app.hud!.el.append(host); app.hud!.el.classList.add('laboratorio');
  };
  start();
}
