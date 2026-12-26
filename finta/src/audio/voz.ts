// The narrator uses the voice of the device itself. Only voices that live in the device are used: no text leaves it.
import { LINES, type Moment } from '../data/narracao.ts';
import { store } from '../meta/save.ts';
import { T } from '../ui/text.ts';
import type { Event, Match } from '../sim/match.ts';
import { POWERS } from '../data/powers.ts';
const LANG = { pt: 'pt', en: 'en', es: 'es' }, plain = (n: string) => n.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()); // a name in capitals would be spelled out
// Pure: which moment an event is. The match already has the new score when it tells of a goal.
export function moment(e: Event, m: Match): Moment | null {
  const { player: a, bot: b } = m.score;
  if (e.type === 'start') return a + b ? null : 'inicio'; if (e.type === 'shift') return 'muda'; if (e.type === 'tick' && e.what === '5') return null;
  if (e.type === 'power') return e.side === 'player' ? 'poder' : 'poder_dele'; if (e.type === 'end') return a > b ? a - b >= 4 ? 'goleada' : 'vitoria' : a < b ? 'derrota' : 'empate';
  if (e.type === 'goal') { if (e.side === 'player') return m.timer <= 5 ? 'meu_fim' : a === b ? 'meu_empata' : a - b === 1 && b > 0 ? 'meu_vira' : m.touched?.side === 'player' && m.touched.how === 'head' ? 'cabeca' : 'meu'; return b - a === 1 && a > 0 ? 'dele_vira' : 'dele'; }
  return null;
}
class Narrator {
  onDuck: (on: boolean) => void = () => {}; private weight = 0; private last = ''; private free = 0;
  get can() { return typeof speechSynthesis !== 'undefined'; }
  voice(): SpeechSynthesisVoice | null { if (!this.can) return null; const l = LANG[store.data.settings.lang], own = speechSynthesis.getVoices().filter(v => v.localService && v.lang.toLowerCase().startsWith(l)), first = { pt: 'pt-br', en: 'en-us', es: 'es-' }[store.data.settings.lang]; return own.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(first) && /natural|neural/i.test(v.name)) ?? own.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(first)) ?? own[0] ?? null; }
  tell(k: Moment, eu: string, ele: string, poder = '') {
    const s = store.data.settings; if (!s.voice || s.muted || !s.volume || !this.can || document.hidden) return; const { w, say } = LINES[k], now = performance.now(); if (speechSynthesis.speaking && w <= this.weight || w < 3 && now < this.free) return;
    const v = this.voice(); if (!v) return; const line = say.filter(x => x !== this.last), text = line[Math.floor(Math.random() * line.length)] ?? say[0]; this.last = text; this.weight = w; this.free = now + 6000; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(T(text, { eu: plain(eu), ele: plain(ele), poder: poder ? T(POWERS[poder].name) : '' })); u.voice = v; u.lang = v.lang; u.rate = w > 3 ? 1.18 : 1.1; u.pitch = w > 3 ? 1.1 : 1; u.volume = Math.min(1, s.volume * 1.1); u.onstart = () => this.onDuck(true); u.onend = u.onerror = () => { this.weight = 0; this.onDuck(false); }; speechSynthesis.speak(u);
  }
  hear(e: Event, m: Match, eu: string, ele: string, lob = false) { let k = moment(e, m); if (k === 'meu' && lob) k = 'cobertura'; if (k) this.tell(k, eu, ele, k.startsWith('poder') ? e.what : ''); }
  stop() { if (this.can) speechSynthesis.cancel(); this.weight = 0; this.onDuck(false); }
}
export const narrator = new Narrator();
