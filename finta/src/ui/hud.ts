// What the match shows over the pitch: score, clock, powers, count, goal call, rival card and touch buttons.
import { h, icon, clear } from './dom.ts';
import { I } from './icones.ts';
import { T } from './text.ts';
import { POWERS } from '../data/powers.ts';
import { teamColours } from '../data/wardrobe.ts';
import { rivalOf } from '../data/rivals.ts';
import { placeRule } from '../meta/lugar.ts';
import { SIDE_COLOR, clockText, dress, rgb, sides } from '../data/cores.ts';
import { input, keyName, type Action } from '../input/input.ts';
import { store } from '../meta/save.ts';
import { SIDES, type Side } from '../sim/field.ts';
import type { Event } from '../sim/match.ts';
import type { Game } from '../game.ts';
import { SAY, type Lesson } from '../meta/primeira.ts';
import { energy } from './modes.ts';

// The button of an action, said for what the person is holding.
export const how = (k: 'andar' | 'chutar' | 'pular' | 'cabecear') => { const key = store.data.settings.keys, d = input.lastDevice; return k === 'andar' ? d === 'touch' ? T('Segure ▶ para andar.') : d === 'pad' ? T('A alavanca anda.') : T('{a} e {b} andam.', { a: keyName(key.left[0]), b: keyName(key.right[0]) }) : k === 'chutar' ? d === 'touch' ? T('Toque em Chutar.') : d === 'pad' ? T('X chuta.') : T('{a} chuta.', { a: keyName(key.kick[0]) }) : k === 'cabecear' ? d === 'touch' ? T('Toque em Cabecear.') : d === 'pad' ? T('Y cabeceia.') : T('{a} cabeceia.', { a: keyName(key.head[0]) }) : d === 'touch' ? T('Toque em Pular.') : d === 'pad' ? T('A pula.') : T('{a} pula.', { a: keyName(key.jump[0]) }); };
export class Hud {
  private colours: Record<Side, string>;
  private device = ''; readonly el: HTMLElement; private score: Record<Side, HTMLElement>; private clock: HTMLElement; private count = h('div.contagem'); private banner: HTMLElement | null = null; private power: Record<Side, HTMLElement>; private shown = { player: '', bot: '' }; private tip: HTMLElement | null = null; private tipText = ''; private game: Game; private reel: HTMLElement | null = null;
  constructor(game: Game, onPause: () => void) {
    this.game = game; const s = game.setup, colours = this.colours = dress(sides(teamColours(s.me.look), teamColours(s.foe.look)), store.data.settings.vision === 'contrast'), solo = s.mode === 'training' || s.mode === 'skill' && !s.rival, skill = s.mode === 'skill';
    this.score = { player: h('span.gols', null, '0'), bot: h('span.gols', null, '0') }; this.clock = h('div.relogio', { role: 'timer' }, clockText(s.time, s.time)); this.power = { player: h('div.poder.meu', { hidden: true }), bot: h('div.poder.dele', { hidden: true }) };
    const side = (k: Side, name: string) => h('div.lado' + (k === 'bot' ? '.dela' : '') + (rgb(colours[k]).reduce((n, v, i) => n + v * [.3, .59, .11][i], 0) > 165 ? '.claro' : '') + (name.length > 8 ? '.comprido' : ''), { style: { '--cor': colours[k] } }, h('b', null, name.toUpperCase()), this.score[k]);
    this.el = h('div.jogo', null, solo ? null : h('div.placar', null, side('player', s.me.name), this.clock, side('bot', s.foe.name)), this.power.player, this.power.bot, h('button.redondo.pausar', { on: onPause, label: 'Pausar' }, icon(I.pausa, 22)), this.count, this.touch(), h('p.deite', null, 'Deite o celular: cabe mais campo'));
    if (s.time > 99) this.clock.classList.add('longo'); if (s.mode === 'versus') this.el.classList.add('dupla');
    if (solo || skill || s.first) { this.tip = h('div.dica', { role: 'status' }); this.el.append(this.tip); }
  }
  private touch() {
    const key = (a: Action, text: string, cls = '') => { const b = h('button' + cls, { label: a === 'left' ? 'Andar para a esquerda' : a === 'right' ? 'Andar para a direita' : text }, text); const set = (on: boolean) => (e: PointerEvent) => { e.preventDefault(); if (on) try { b.setPointerCapture(e.pointerId); } catch {} b.classList.toggle('on', on); input.hold(a, on); }; b.onpointerdown = set(true); b.onpointerup = b.onpointercancel = b.onlostpointercapture = set(false); return b; };
    if (this.game.setup.mode === 'versus') return [0, 1].map(who => { const two = (a: Action, text: string, cls = '') => { const b = h('button' + cls, { label: text }, text), set = (on: boolean) => (e: PointerEvent) => { e.preventDefault(); if (on) try { b.setPointerCapture(e.pointerId); } catch {} b.classList.toggle('on', on); input.hold(a, on, who); }; b.onpointerdown = set(true); b.onpointerup = b.onpointercancel = b.onlostpointercapture = set(false); return b; }; return h('div.toque.quatro' + (who ? '.dir' : '.esq'), null, two('kick', 'Chutar', '.chuta'), two('jump', 'Pular'), two('head', 'Cabecear', '.testa'), two('left', '◀'), two('right', '▶')); });
    // The two walking buttons are one surface: the thumb slides from one to the other.
    const left = key('left', '◀'), right = key('right', '▶'), pad = h('div.toque.esq', null, left, right), move = (e: PointerEvent) => { const r = right.getBoundingClientRect(), on = e.clientX >= r.left - 5; for (const [b, a, v] of [[left, 'left', !on], [right, 'right', on]] as const) { b.classList.toggle('on', v); input.hold(a, v); } };
    pad.addEventListener('pointermove', e => { if (e.buttons || e.pressure > 0) move(e); });
    return [pad, h('div.toque.dir', null, key('head', 'Cabecear', '.testa'), key('jump', 'Pular', '.pula'), key('kick', 'Chutar', '.chuta'))];
  }
  hear(e: Event) {
    const s = this.game.setup;
    if (e.type === 'count') clear(this.count, h('span', null, e.what === '0' ? 'Já!' : e.what!));
    if (e.type === 'shift' && s.rival) this.say(rivalOf(s.rival).turn?.say ?? '');
    if (e.type === 'aviso') { if (s.place) this.say(placeRule(s)); else if (!store.data.seen.includes('onda' + s.arena)) { store.data.seen.push('onda' + s.arena); this.say(placeRule(s)); } }
    if (e.type === 'anulado') this.say('Com o pé não vale. Só de cabeça!');
    if (e.type === 'start') { clear(this.count); }
    if (e.type === 'goal' && e.side) { this.banner?.remove(); const name = e.side === 'player' ? s.me.name : s.foe.name; this.banner = h('div.faixa-gol' + (e.side === 'player' ? '' : '.la'), { role: 'status', style: { '--cor': this.colours[e.side] } }, 'GOL', h('span', null, name.toUpperCase())); this.el.append(this.banner); }
    if (e.type === 'kickoff' || e.type === 'end') { this.banner?.remove(); this.banner = null; }
  }
  private bars: HTMLElement | null = null;
  energy(n: number, beaten: number) { this.bars?.remove(); this.bars = h('div.folego', null, energy(n), h('b', null, T(beaten === 1 ? '1 vencido' : '{n} vencidos', { n: beaten }))); this.el.append(this.bars); }
  // One short line over the match: a boss that changed, a place that speaks for the first time.
  private line: HTMLElement | null = null;
  say(text: string, gold = false) { if (!text) return; this.line?.remove(); const l = this.line = h('div.recado' + (gold ? '.ouro' : ''), { role: 'status' }, text); this.el.append(l); setTimeout(() => l.remove(), 3200); }
  replay(on: boolean) { this.el.classList.toggle('reprise', on); this.reel?.remove(); this.reel = null; if (on) { this.banner?.remove(); this.banner = null; this.reel = h('button.tarja', { on: () => this.game.stopReplay() }, h('b', null, 'REPLAY'), h('span', null, input.lastDevice === 'touch' ? 'Toque para pular' : 'Chute para pular')); this.el.append(this.reel); } }
  frame() {
    const { m } = this.game, P = m.powers;
    for (const s of SIDES) { const v = String(m.score[s]); if (this.score[s].textContent !== v) { this.score[s].textContent = v; if (!store.data.settings.still) { this.score[s].animate([{ scale: '1.9', filter: 'brightness(3.2)' }, { scale: '.94', filter: 'brightness(1.5)', offset: .45 }, { scale: '1', filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); this.score[s].parentElement!.animate([{ filter: 'brightness(2.1)' }, { filter: 'none' }], { duration: 900, easing: 'ease-out' }); } } } // the number lands and lights its side
    const t = clockText(m.timer, this.game.setup.time); if (this.clock.textContent !== t) { this.clock.textContent = t; this.clock.classList.toggle('fim', m.timer <= 5); this.clock.classList.toggle('longo', t.length > 3); }
    for (const s of SIDES) {
      const b = P.buffs[s], box = this.power[s], id = b?.type ?? ''; if (id !== this.shown[s]) { this.shown[s] = id; box.hidden = !b; if (b) { box.style.setProperty('--cor', SIDE_COLOR[s]); clear(box, icon(POWERS[b.type].icon, 24), h('span', null, POWERS[b.type].name), h('i')); } }
      if (b) (box.lastElementChild as HTMLElement).style.setProperty('--fill', Math.round(100 * Math.max(0, b.end - P.tick) / POWERS[b.type].time) + '%');
    }
    const tr = this.game.training; if (tr && this.tip) { const k = tr.note.text + tr.note.tone; if (k !== this.tipText) { this.tipText = k; this.tip.className = 'dica ' + tr.note.tone; const keys = store.data.settings.keys, hint = tr.task.keys === 'move' ? T('{a} e {b} andam.', { a: keyName(keys.left[0]), b: keyName(keys.right[0]) }) : tr.task.keys === 'jump' ? T('{a} pula.', { a: keyName(keys.jump[0]) }) : tr.task.keys === 'kick' ? T('{a} chuta.', { a: keyName(keys.kick[0]) }) : tr.task.keys === 'head' ? T('{a} cabeceia.', { a: keyName(keys.head[0]) }) : ''; clear(this.tip, h('strong', null, tr.note.text), tr.note.tone ? null : h('span', null, hint && input.lastDevice === 'keys' ? h('b', null, hint + ' ') : null, tr.task.how)); } }
    const f = this.game.first; if (f && this.tip) { const k = m.phase === 'count' && f.open ? '' : f.now; if (k !== this.tipText || input.lastDevice !== this.device) { this.tipText = k; this.device = input.lastDevice; this.tip.hidden = !k; if (k) { const [a, b] = SAY[k as Exclude<Lesson, ''>]; clear(this.tip, h('strong', null, a), h('span', null, k === 'andar' || k === 'chutar' || k === 'pular' || k === 'cabecear' ? [h('b', null, how(k)), ' '] : null, b)); } for (const b of this.el.querySelectorAll<HTMLElement>('.toque button')) b.classList.toggle('brilha', k === 'andar' ? b.textContent === '▶' : k === 'chutar' ? b.classList.contains('chuta') : k === 'pular' ? b.classList.contains('pula') : k === 'cabecear' && b.classList.contains('testa')); } }
    const q = this.game.skill; if (q && this.tip) { const [a, b] = q.progress, k = q.note.text + q.note.tone + a + '/' + b + Math.ceil(q.left); if (k !== this.tipText) { this.tipText = k; this.tip.className = 'dica ' + q.note.tone; clear(this.tip, h('strong', null, q.note.text), q.note.tone ? null : h('span', null, q.skill.how), h('div.conta', null, b > 1 ? h('b', null, a + ' / ' + b) : null, h('span', null, Math.ceil(q.left) + ' s'))); } }
    if (this.game.resuming && !this.count.firstChild) clear(this.count, h('span', null, 'Já!')); else if (!this.game.resuming && m.phase === 'play' && this.count.firstChild) clear(this.count);
  }
}
