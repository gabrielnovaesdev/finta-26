// The opening. The person's own athlete walks out of the dressing room and into the light, played by the same scene as the game.
// Eight seconds, five cuts, any button ends it.
import { h } from './dom.ts';
import { T } from './text.ts';
import { sound } from '../audio/sound.ts';
import { store } from '../meta/save.ts';
import type { Act, Shot, Stage } from '../render/stage.ts';

const mix = (a: number, b: number, k: number) => a + (b - a) * k, soft = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
// k runs from 0 to 1 inside each cut. Lengths are metres of the pitch, the athlete is a little over one.
type Cut = { time: number; shot(k: number, t: number, me: Omit<Act, 'x'>, ball: number): Shot };
const PACE = 1.55, CUTS: Cut[] = [
  // Boots on wet concrete, the light behind them.
  { time: 1.9, shot: (k, t, me) => { const z = mix(-1.5, -1.5 + 1.9 * PACE * .6, k); return { cx: .06, cy: .235, height: .62, eye: { y: .10, far: 2.3, plane: z + .1, side: -.35 }, key: .10, glow: .8, acts: [{ ...me, act: 'corrida', speed: PACE, x: 0, z, face: .18 }] }; } },
  // The number on the back, walking to the mouth of the tunnel.
  { time: 1.9, shot: (k, t, me) => { const z = mix(.5, .5 - 1.9 * PACE * .6, k); return { cx: .10, cy: mix(.70, .72, k), height: mix(1.02, 1.12, k), eye: { y: .74, far: 2.6, plane: z, side: .3 }, key: .34, glow: 1.15, acts: [{ ...me, act: 'corrida', speed: PACE, x: 0, z, face: Math.PI - .12 }] }; } },
  // The face, as the lamps come on.
  { time: 1.9, shot: (k, t, me) => ({ cx: mix(-.05, .02, k), cy: 1.0, height: mix(.46, .40, soft(k)), eye: { y: .98, far: 3.2, side: .2 }, key: mix(.12, .92, soft(k * 1.8 - .5)), glow: mix(.22, .62, k), acts: [{ ...me, x: 0, act: 'parado', mood: 'foco', face: mix(.62, .48, k) }] }) },
  // The ball waits. One step, one kick, straight at the lens.
  { time: 1.5, shot: (k, t, me, ball) => { const f = (k - .52) / .48, fly = Math.max(0, f); return { cx: .22, cy: mix(.60, .56, k), height: mix(1.62, 1.46, soft(k)), eye: { y: .42, far: 3.4, side: .5 }, key: .8, glow: 1.2, ball: { n: ball, x: mix(.42, .30, fly), y: .113 + fly * .52, r: .113 * (1 + fly * fly * 9), rest: k < .52 }, acts: [{ ...me, x: 0, act: 'chute', at: k < .24 ? 0 : (k - .24) / .28 * 7.5, turn: -.5, mood: 'foco' }] }; } },
];
const TOTAL = CUTS.reduce((n, c) => n + c.time, 0), NAME = 1.9;

export class Opening {
  readonly done: Promise<void>; private end!: () => void; private el: HTMLElement; private born = 0; private at = -1; private named = false; private over = false;
  private stage: Stage; private me: Omit<Act, 'x'>; private ball: number;
  constructor(stage: Stage) {
    const d = store.data; this.stage = stage; this.me = { side: 'player', look: { ...d.look, name: d.name, num: d.number } }; this.ball = Number(d.look.ball ?? 0); this.done = new Promise(r => { this.end = r; });
    this.el = h('div.filme', { role: 'img', label: 'Fominha' }, h('i.luz'), h('b.nome-jogo', { 'aria-hidden': 'true' }), h('button.pula-filme', { on: () => this.finish() }, 'Pular')); document.body.append(this.el); document.body.classList.add('filmando');
    addEventListener('keydown', this.skip, true); this.el.addEventListener('pointerdown', () => this.finish());
  }
  private skip = (e: KeyboardEvent) => { if (e.repeat || /^(Shift|Control|Alt|Meta|Tab)/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); this.finish(); };
  private finish() { if (this.over) return; this.over = true; document.body.classList.remove('filmando'); removeEventListener('keydown', this.skip, true); this.el.classList.add('sai'); setTimeout(() => this.el.remove(), 620); this.end(); }
  frame(now: number) {
    this.born ||= now; const t = (now - this.born) / 1000; if (this.over) return;
    if ([...navigator.getGamepads?.() ?? []].some(p => p?.buttons.some(b => b.pressed)) && t > .5) { this.finish(); return; }
    let i = 0, u = t; while (i < CUTS.length - 1 && u > CUTS[i].time) u -= CUTS[i++].time;
    if (i !== this.at) { this.at = i; this.el.dataset.corte = String(i); sound.play(['pulso', 'pulso', 'presagio', 'pulso'][i], .7); if (i) this.stage.cut(); }
    const k = Math.min(1, u / CUTS[i].time); if (!this.named && t > TOTAL - .06) { this.named = true; this.el.classList.add('nome'); sound.play('hit', 1); sound.play('goal', .8); } if (t > TOTAL + NAME) { this.finish(); return; }
    this.stage.menu(now, CUTS[i].shot(k, t, this.me, this.ball));
  }
}
// Holds the loading picture until somebody touches something: the sound may only begin after that.
export const knock = (veil: HTMLElement) => new Promise<void>(go => {
  veil.querySelector('.centro')!.append(h('p.aperte', { role: 'status' }, matchMedia('(pointer:coarse)').matches ? T('Toque para começar') : T('Aperte qualquer tecla'))); veil.classList.add('espera'); let on = true;
  const end = (e?: Event) => { if (!on || (e instanceof KeyboardEvent && /^(Shift|Control|Alt|Meta|Tab|F\d+)/.test(e.key))) return; on = false; e?.stopPropagation(); if (e instanceof KeyboardEvent) e.preventDefault(); removeEventListener('keydown', end, true); removeEventListener('pointerdown', end, true); go(); }, pad = () => { if (!on) return; if ([...navigator.getGamepads?.() ?? []].some(p => p?.buttons.some(b => b.pressed))) { end(); return; } requestAnimationFrame(pad); };
  setTimeout(() => { addEventListener('keydown', end, true); addEventListener('pointerdown', end, true); pad(); }, 60);
});
