// Keyboard, touch and gamepads become the same few bits per step. Two people can play on one keyboard or two pads.
import { HEAD, HOLD, JUMP, KICK, LEFT, RIGHT } from '../sim/match.ts';
import { store } from '../meta/save.ts';

export type Action = 'left' | 'right' | 'jump' | 'kick' | 'head';
const ACTIONS: Action[] = ['left', 'right', 'jump', 'kick', 'head'], TAP: Partial<Record<Action, number>> = { jump: JUMP, kick: KICK, head: HEAD };
class Input {
  private down = new Set<string>(); private pressed = [0, 0]; private touches = [0, 1].map(() => ({ left: false, right: false, jump: false, kick: false, head: false })); private pads: { held: number; nav: Record<string, number> }[] = [];
  onPause: () => void = () => {}; onNav: (d: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'prev' | 'next') => boolean = () => false; capture: ((code: string) => void) | null = null; playing = false; versus = false; lastDevice: 'keys' | 'touch' | 'pad' = 'keys';
  start() {
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); const run = this.capture; this.capture = null; run(e.code); return; }
      const t = e.target as HTMLElement; if (t.matches?.('input:not([type=range]):not([type=checkbox]), textarea, select')) return;
      this.lastDevice = 'keys';
      if (this.playing) {
        const k = this.find(e.code); if (k) { e.preventDefault(); if (!e.repeat) { this.down.add(e.code); this.pressed[k[1]] |= TAP[k[0]] ?? 0; } return; }
      } else {
        const nav = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.code as 'ArrowUp']; if (nav && !t.matches?.('input') && this.onNav(nav)) { e.preventDefault(); return; }
        if (e.code === 'Escape' && this.onNav('back')) { e.preventDefault(); return; }
      }
      if (store.data.settings.keys.pause.includes(e.code) && !e.repeat) this.onPause();
    });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => { this.clear(); if (this.playing) this.onPause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.onPause(); });
  }
  private find(code: string): [Action, number] | null {
    const keys = store.data.settings.keys;
    if (this.versus) { // one keyboard, two people: letters for one, arrows for the other
      const at = ({ KeyA: ['left', 0], KeyD: ['right', 0], KeyW: ['jump', 0], Space: ['kick', 0], KeyF: ['head', 0], ArrowLeft: ['left', 1], ArrowRight: ['right', 1], ArrowUp: ['jump', 1], Enter: ['kick', 1], NumpadEnter: ['kick', 1], Numpad0: ['kick', 1], ShiftRight: ['head', 1], NumpadDecimal: ['head', 1] } as Record<string, [Action, number]>)[code]; if (at) return at;
    }
    for (const a of ACTIONS) if (keys[a].includes(code)) return [a, 0];
    return null;
  }
  clear() { this.down.clear(); this.pressed = [0, 0]; for (const t of this.touches) Object.assign(t, { left: false, right: false, jump: false, kick: false, head: false }); }
  hold(a: Action, on: boolean, who = 0) { const t = this.touches[who]; if (on && !t[a]) this.pressed[who] |= TAP[a] ?? 0; t[a] = on; this.lastDevice = 'touch'; }
  // Bits of one person for this step. Presses are delivered once.
  take(who = 0): number {
    let bits = this.pressed[who]; this.pressed[who] = 0; const keys = [...this.down].map(c => this.find(c)).filter(k => k && k[1] === who).map(k => k![0]);
    for (const a of ACTIONS) if (this.touches[who][a]) keys.push(a);
    if (keys.includes('left')) bits |= LEFT; if (keys.includes('right')) bits |= RIGHT; if (keys.includes('jump')) bits |= HOLD;
    const pad = this.pads[this.versus ? this.seat(who) : 0]?.held ?? 0; return bits | pad;
  }
  // With one pad and two people, the pad is of the guest and the keyboard of the owner.
  private seat(who: number) { return this.pads.length === 1 ? who ? 0 : 9 : who; }
  // Reads the pads once per frame. In menus the stick and the cross move the focus.
  poll(now: number) {
    const list = navigator.getGamepads?.() ?? []; let n = 0;
    for (const g of list) {
      if (!g?.connected) continue; const was = this.pads[n] ?? { held: 0, nav: {} }, b = (i: number) => !!g.buttons[i]?.pressed, x = g.axes[0] ?? 0, y = g.axes[1] ?? 0;
      const left = b(14) || x < -.4, right = b(15) || x > .4, jump = b(0) || b(12) && this.playing, kick = b(2) || b(1) && this.playing || b(7), head = b(3) || b(5) && this.playing, up = b(12) || y < -.55, down = b(13) || y > .55;
      if (left || right || jump || kick || head || up || down || b(9)) this.lastDevice = 'pad';
      const tap = (id: string, on: boolean, every = 0) => { const t = was.nav[id]; if (!on) { delete was.nav[id]; return false; } if (t === undefined) { was.nav[id] = now + (every ? 380 : 1e12); return true; } if (every && now >= t) { was.nav[id] = now + every; return true; } return false; };
      const who = this.versus ? list.filter(p => p?.connected).length === 1 ? 1 : Math.min(n, 1) : 0; if (tap('jump', jump) && this.playing) this.pressed[who] |= JUMP; if (tap('kick', kick) && this.playing) this.pressed[who] |= KICK; if (tap('head', head) && this.playing) this.pressed[who] |= HEAD;
      if (tap('start', b(9))) this.onPause();
      if (!this.playing) { for (const [id, on] of [['up', up], ['down', down], ['left', left], ['right', right]] as const) if (tap('n' + id, on, 130)) this.onNav(id); if (tap('ok', b(0))) this.onNav('ok'); if (tap('back', b(1))) this.onNav('back'); if (tap('prev', b(4))) this.onNav('prev'); if (tap('next', b(5))) this.onNav('next'); }
      was.held = (left ? LEFT : 0) | (right ? RIGHT : 0) | (jump ? HOLD : 0); this.pads[n++] = was;
    }
    this.pads.length = n;
  }
  rumble(force: number, ms: number) { if (!store.data.settings.rumble) return; for (const g of navigator.getGamepads?.() ?? []) (g as any)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, force), weakMagnitude: Math.min(1, force * .7) }).catch?.(() => {}); if (this.lastDevice === 'touch') navigator.vibrate?.(Math.round(ms * .35)); }
}
export const input = new Input();
export const keyName = (code: string) => ({ Space: 'Espaço', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl' } as Record<string, string>)[code] ?? code.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
