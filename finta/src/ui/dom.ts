// A small element builder. Every text goes through T, so a screen written in Portuguese is also the key of its translation.
import { T } from './text.ts';
import { sound } from '../audio/sound.ts';
type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, any>;
export function h(tag: string, props?: Props | null, ...kids: Child[]): HTMLElement {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  if (name === 'button') { (e as HTMLButtonElement).type = 'button'; }
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on' && typeof v === 'function') { e.addEventListener('click', ev => { sound.play('tap'); v(ev); }); continue; }
    if (k.startsWith('on')) { e.addEventListener(k.slice(2), v); continue; }
    if (k === 'style') { for (const [p, x] of Object.entries(v)) e.style.setProperty(p, String(x)); continue; }
    if (k === 'label') { e.setAttribute('aria-label', T(v)); continue; }
    if (k in e && typeof v !== 'string') { (e as any)[k] = v; continue; }
    e.setAttribute(k, v === true ? '' : String(v));
  }
  // The part of the bar already filled follows the thumb.
  if (name === 'input' && props?.type === 'range') { const i = e as HTMLInputElement, fill = () => i.style.setProperty('--v', 100 * (Number(i.value) - Number(i.min || 0)) / (Number(i.max || 100) - Number(i.min || 0)) + '%'); i.value = props.value; fill(); i.addEventListener('input', fill); }
  const put = (c: Child) => { if (Array.isArray(c)) c.forEach(put); else if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : typeof c === 'string' ? T(c) : String(c)); };
  kids.forEach(put); return e;
}
export const clear = (e: HTMLElement, ...kids: Child[]) => { e.replaceChildren(); e.append(...(h('div', null, ...kids).childNodes as any)); return e; };
export const icon = (d: string, size = 24) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '-18 -18 36 36'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size)); s.setAttribute('aria-hidden', 'true'); s.classList.add('icone'); p.setAttribute('d', d); s.append(p); return s; };

// Focus moves by where things are on the screen, for keyboard and gamepad.
const SEL = 'button:not(:disabled), input, select, textarea, a[href], [tabindex="0"]';
export function moveFocus(root: HTMLElement, d: 'up' | 'down' | 'left' | 'right'): boolean {
  const all = [...root.querySelectorAll<HTMLElement>(SEL)].filter(e => e.offsetParent && !e.closest('[inert]')); if (!all.length) return false;
  const now = document.activeElement as HTMLElement; if (!all.includes(now)) { (all.find(e => e.matches('.principal')) ?? all[0]).focus(); return true; }
  if (now.matches('input[type=range]') && (d === 'left' || d === 'right')) { const i = now as HTMLInputElement; if (d === 'left') i.stepDown(); else i.stepUp(); i.dispatchEvent(new Event('input', { bubbles: true })); return true; }
  const r = now.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best: HTMLElement | null = null, cost = 1e9;
  for (const e of all) {
    if (e === now) continue; const q = e.getBoundingClientRect(), dx = q.x + q.width / 2 - cx, dy = q.y + q.height / 2 - cy, along = d === 'left' ? -dx : d === 'right' ? dx : d === 'up' ? -dy : dy, side = d === 'left' || d === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along < 6) continue; const c = along + side * 2.2; if (c < cost) { cost = c; best = e; }
  }
  // Nothing further that way: the page itself moves, so a long list can be read without a mouse.
  if (!best && (d === 'up' || d === 'down')) { const box = [...root.querySelectorAll<HTMLElement>('.corpo, .fim > section')].find(e => e.scrollHeight > e.clientHeight + 4); box?.scrollBy({ top: (d === 'down' ? .6 : -.6) * box.clientHeight }); }
  best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true;
}
