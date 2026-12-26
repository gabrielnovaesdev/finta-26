// Inspection room: every animation, celebration, expression and build on one athlete. Open with ?estudio=1.
import { clear, h } from './dom.ts';
import { CLIPS, type Mood } from '../render/clips.ts';
import type { Shot, Stage } from '../render/stage.ts';
import { store } from '../meta/save.ts';
import { DEUS } from '../data/kit.ts';

const MOODS: Mood[] = ['foco', 'esforco', 'susto', 'raiva', 'alegria', 'deboche', 'tristeza', 'dor', 'confianca'];
export function studio(stage: Stage, root: HTMLElement) {
  let id = 'parado', speed = 1, mood: Mood | undefined, build = 1, turn = -.1, god = false, at = 0, last = 0, hold = false; const out = h('output'), bar = h('input', { type: 'range', min: '0', max: '1000', value: '0', label: 'Momento', oninput: () => { hold = true; at = Number((bar as HTMLInputElement).value) / 1000 * CLIPS[id].keys.at(-1)!.t; } }) as HTMLInputElement;
  const groups = [...new Set(Object.values(CLIPS).map(c => c.group).filter(Boolean))], host = h('div.pilha');
  const pick = (list: [string, string][], now: string, run: (v: string) => void) => h('div.fileira', null, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(v === now), on: () => { run(v); draw(); } }, t)));
  const draw = () => clear(host, ...groups.map(g => h('div', null, h('b', null, g), pick(Object.values(CLIPS).filter(c => c.group === g).map(c => [c.id, c.name]), id, v => { id = v; at = 0; hold = false; }))),
    h('b', null, 'Expressão'), pick([['', 'Da animação'], ...MOODS.map(m => [m, m] as [string, string])], mood ?? '', v => { mood = (v || undefined) as Mood; }), h('b', null, 'Corpo'), pick([['0', 'Leve'], ['1', 'Atlético'], ['2', 'Forte']], String(build), v => { build = Number(v); }),
    h('b', null, 'Velocidade'), pick([['.1', '10%'], ['.25', '25%'], ['.5', '50%'], ['1', '100%']], String(speed).replace('0.', '.'), v => { speed = Number(v); hold = false; }), h('b', null, 'Vista'), pick([['-1.2', 'Lado'], ['-.1', 'Frente'], ['1.4', 'Outro lado'], ['3', 'Costas']], String(turn).replace('0.', '.'), v => { turn = Number(v); }), pick([['0', 'Seu visual'], ['1', 'DEUS']], god ? '1' : '0', v => { god = v === '1'; }));
  draw(); root.replaceChildren(h('div.folha', { style: { background: 'linear-gradient(90deg,#04071af7 0 46%,transparent 60%)' } }, h('header.cabeca', null, h('h2', null, 'Estúdio'), out), h('main.corpo', { style: { width: '46%' } }, bar, host)));
  return (now: number) => {
    const c = CLIPS[id], T = c.keys.at(-1)!.t, unit = c.group === 'Chute' || id === 'chute_poder' ? 60 : 1; if (!hold) { at += Math.min(.05, (now - last) / 1000) * speed * unit; if (at > T + (c.loop ? 0 : .5 * unit)) at = 0; bar.value = String(Math.min(1, at / T) * 1000); } last = now; out.textContent = Math.min(at, T).toFixed(2) + ' / ' + T.toFixed(2) + (unit === 60 ? ' quadros' : ' s');
    const look = { ...store.data.look, build, ...(god ? DEUS : {}) }, shot: Shot = { cx: 0, cy: .78, height: 2.3, shift: -.26, acts: [{ side: 'player', look, x: 0, act: id, at: Math.min(at, T), turn, yaw: 0, mood }] }; stage.menu(now, shot);
  };
}
