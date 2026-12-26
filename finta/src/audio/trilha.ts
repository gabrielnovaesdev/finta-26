// Plays the theme of the place and follows the match: layers come in with the ball, the clock and the score.
import { THEMES, type Drum, type Theme } from '../data/temas.ts';
export interface Note { step: number; kind: Drum | 'bass' | 'chord' | 'pad' | 'lead'; hz?: number[]; len: number; vol: number }
export interface Mood { level: 0 | 1 | 2 | 3; ahead: number } // 0 menu, 1 play, 2 pressure, 3 the last seconds; ahead: goals in front
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
// Pure: which notes one bar has in this mood.
export function bar(t: Theme, n: number, mood: Mood): Note[] {
  const out: Note[] = [], c = t.chords[n % t.chords.length], at = (d: number) => t.root + c[0] + d, last = n % 4 === 3, hit = (p: string, f: (s: number, ch: string) => void) => { for (let s = 0; s < 16; s++) if (p[s] !== '.' && p[s] !== '-') f(s, p[s]); };
  const drums = (set: Partial<Record<Drum, string>>, k: number) => { for (const [kind, p] of Object.entries(set)) hit(p, (step, ch) => out.push({ step, kind: kind as Drum, len: 1, vol: (ch === 'X' ? 1 : .58) * k })); };
  if (mood.level === 0) { const [soft] = Object.entries(t.drums).slice(-1); drums({ [soft[0]]: soft[1] }, .4); } else drums(t.drums, .9); if (mood.level >= 2) drums(t.more, .8);
  if (mood.level === 3) for (let s = 0; s < 16; s += 4) out.push({ step: s, kind: 'bumbo', len: 1, vol: .8 }); if (last && mood.level > 0) for (const s of [12, 13, 14, 15]) out.push({ step: s, kind: 'tom', len: 1, vol: .4 + (s - 12) * .1 });
  hit(t.bass, (step, ch) => out.push({ step, kind: 'bass', hz: [hz(at(({ 0: 0, 3: c[1] - c[0], 5: 7, 8: 12 } as Record<string, number>)[ch]) - (t.root + c[0] > 44 ? 12 : 0))], len: 2, vol: mood.level ? 1 : .6 }));
  hit(t.hits, step => out.push({ step, kind: 'chord', hz: c.map(d => hz(t.root + 12 + d)), len: 2, vol: mood.level === 0 ? .8 : .62 })); if (t.tone.pad) out.push({ step: 0, kind: 'pad', hz: c.map(d => hz(t.root + 12 + d)), len: 16, vol: t.tone.pad * (mood.ahead < 0 ? 1.25 : 1) });
  // The melody belongs to who is in front, and to the menu.
  if (mood.level === 0 ? n % 8 > 3 : mood.ahead > 0) { const p = t.lead[n % 4]; hit(p, (step, ch) => { const d = parseInt(ch, 16); let len = 2; while (p[step + len / 2] === '-' && len < 8) len += 3; out.push({ step, kind: 'lead', hz: [hz(t.root + 24 + t.scale[d % 7] + 12 * Math.floor(d / 7))], len, vol: mood.level ? .8 : .6 }); }); }
  return out;
}
export class Trilha {
  private ctx: BaseAudioContext; private out: GainNode; private lp: BiquadFilterNode; private noise: AudioBuffer; private id = ''; private next = 0; private step = 0; private n = 0; private notes: Note[] = []; mood: Mood = { level: 0, ahead: 0 };
  constructor(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) { this.ctx = ctx; this.noise = noise; this.out = ctx.createGain(); this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.lp.connect(this.out).connect(out); }
  get theme() { return THEMES[this.id]; }
  play(id: string) { if (id === this.id || !THEMES[id]) return; const t = this.ctx.currentTime, was = !!this.id; this.id = id; this.n = this.step = 0; this.next = t + (was ? .5 : .1); this.out.gain.cancelScheduledValues(t); if (was) { this.out.gain.setTargetAtTime(0, t, .12); this.out.gain.setTargetAtTime(1, t + .5, .05); } }
  // Behind in the score the band sounds further away; in the last seconds it opens.
  feel(m: Mood) { if (m.level === this.mood.level && m.ahead === this.mood.ahead) return; this.mood = m; this.lp.frequency.setTargetAtTime(m.level === 0 ? 5200 : m.level === 3 ? 12000 : m.ahead < 0 ? 1700 : 9000, this.ctx.currentTime, .4); }
  // Called often: writes everything that sounds in the next instants.
  tick(ahead = .14) {
    const t = this.theme; if (!t) return; const now = this.ctx.currentTime; if (this.next < now - .4) this.next = now + .05; // the page was asleep
    while (this.next < now + ahead) { if (this.step === 0) this.notes = bar(t, this.n, this.mood); const sixteenth = 15 / t.bpm / (this.mood.level === 3 ? 1.06 : 1), late = this.step % 2 ? (t.swing ?? 0) * sixteenth : 0; for (const q of this.notes) if (q.step === this.step) this.voice(q, this.next + late, sixteenth, t); this.next += sixteenth; if (++this.step === 16) { this.step = 0; this.n++; } }
  }
  private env(t: number, v: number, a: number, len: number, hold = 0) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (hold) g.gain.setValueAtTime(v, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + len); g.connect(this.lp); return g; }
  private osc(type: OscillatorType, f: number, t: number, len: number, to: AudioNode, end = f, detune = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (end !== f) o.frequency.exponentialRampToValueAtTime(end, t + len * .6); o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + len + .05); }
  private hiss(f: number, q: number, t: number, len: number, v: number, type: BiquadFilterType = 'bandpass') { const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.env(t, v, .002, len)); s.start(t, (t * 1.7) % 2); s.stop(t + len + .05); }
  private voice(q: Note, t: number, u: number, th: Theme) {
    const v = q.vol * th.gain, L = q.len * u;
    switch (q.kind) {
      case 'bumbo': return this.osc('sine', 128, t, .2, this.env(t, .5 * v, .002, .2), 44); case 'surdo': this.osc('sine', v > .7 ? 92 : 74, t, .34, this.env(t, .46 * v, .004, .34), v > .7 ? 62 : 54); return this.hiss(300, 1, t, .03, .10 * v);
      case 'caixa': this.osc('triangle', 210, t, .08, this.env(t, .12 * v, .001, .08), 150); return this.hiss(2300, .7, t, .11, .17 * v); case 'palma': for (const d of [0, .011, .023]) this.hiss(1500, 1.1, t + d, d ? .1 : .02, .2 * v); return;
      case 'chimbal': return this.hiss(8200, .8, t, .035, .10 * v, 'highpass'); case 'ganza': return this.hiss(6200, 1.4, t, .04, .085 * v); case 'tamborim': this.osc('triangle', 760, t, .05, this.env(t, .11 * v, .001, .05), 640); return this.hiss(3400, 2, t, .03, .08 * v);
      case 'agogo': return this.osc('square', q.step % 8 < 4 ? 880 : 660, t, .1, this.env(t, .035 * v, .001, .1)); case 'triangulo': { const g = this.env(t, .03 * v, .001, v > .7 ? .22 : .05); this.osc('sine', 4100, t, .22, g); return this.osc('sine', 6350, t, .22, g); }
      case 'metal': { const g = this.env(t, .05 * v, .001, .26); for (const f of [523, 811, 1307]) this.osc('square', f, t, .26, g); return; } case 'tom': return this.osc('sine', 170 - q.step * 3, t, .16, this.env(t, .28 * v, .002, .16), 84);
      case 'bass': { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.connect(this.env(t, .26 * v * (th.tone.bass === 'sine' || th.tone.bass === 'triangle' ? 1.25 : .8), .006, .1, L * .7)); return this.osc(th.tone.bass, q.hz![0], t, L + .15, f); }
      case 'chord': { const k = th.tone.chord, g = this.env(t, (k === 'metal' ? .028 : k === 'orgao' ? .034 : .05) * v, .003, k === 'corda' ? .22 : k === 'sino' ? .5 : .16, k === 'orgao' ? L * .4 : 0); q.hz!.forEach((f, i) => this.osc(k === 'corda' ? 'triangle' : k === 'sino' ? 'sine' : k === 'orgao' ? 'square' : 'sawtooth', f, t + (k === 'corda' ? i * .008 : 0), .6, g, f, i * 3 - 4)); return; }
      case 'pad': { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(this.env(t, .022 * v, L * .25, L * .5, L * .4)); for (const x of q.hz!) for (const d of [-7, 7]) this.osc('sawtooth', x, t, L * 1.15, f, x, d); return; }
      case 'lead': return this.osc(th.tone.lead, q.hz![0], t, L + .2, this.env(t, (th.tone.lead === 'sine' || th.tone.lead === 'triangle' ? .085 : .036) * v, .01, .16, L * .6));
    }
  }
}
