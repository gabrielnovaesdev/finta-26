// Plays the theme of the place and follows the match: layers come in with the ball, the clock and the score.
import { BAND } from './oficina.ts';
import { THEMES, type Drum, type Theme } from '../data/temas.ts';
export interface Note { step: number; kind: Drum | 'bass' | 'chord' | 'pad' | 'lead'; hz?: number[]; len: number; vol: number }
export interface Mood { level: 0 | 1 | 2 | 3; ahead: number } // 0 menu, 1 play, 2 pressure, 3 the last seconds; ahead: goals in front
const BASE: Record<string, number> = Object.fromEntries(Object.entries(BAND).map(([k, v]) => [k, v.base || 1]));
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
// Pure: which notes one bar has in this mood.
export function bar(t: Theme, n: number, mood: Mood): Note[] {
  const out: Note[] = [], c = t.chords[n % t.chords.length], at = (d: number) => t.root + c[0] + d, last = n % 4 === 3, hit = (p: string, f: (s: number, ch: string) => void) => { for (let s = 0; s < 16; s++) if (p[s] !== '.' && p[s] !== '-') f(s, p[s]); };
  const drums = (set: Partial<Record<Drum, string>>, k: number) => { for (const [kind, p] of Object.entries(set)) hit(p, (step, ch) => out.push({ step, kind: kind as Drum, len: 1, vol: (ch === 'X' ? 1 : .58) * k })); };
  if (mood.level === 0) { const [soft] = Object.entries(t.drums).slice(-1); drums({ [soft[0]]: soft[1] }, .4); } else drums(t.drums, .9); if (mood.level >= 2) drums(t.more, .8);
  if (mood.level === 3) for (let s = 0; s < 16; s += 4) out.push({ step: s, kind: 'bumbo', len: 1, vol: .5 }); if (last && mood.level > 0) for (const s of [12, 13, 14, 15]) out.push({ step: s, kind: 'tom', len: 1, vol: .4 + (s - 12) * .1 });
  hit(t.bass, (step, ch) => out.push({ step, kind: 'bass', hz: [hz(at(({ 0: 0, 3: c[1] - c[0], 5: 7, 8: 12 } as Record<string, number>)[ch]) - (t.root + c[0] > 44 ? 12 : 0))], len: 2, vol: mood.level ? 1 : .6 }));
  hit(t.hits, step => out.push({ step, kind: 'chord', hz: c.map(d => hz(t.root + 12 + d)), len: 2, vol: mood.level === 0 ? .8 : .62 })); if (t.tone.pad) out.push({ step: 0, kind: 'pad', hz: c.map(d => hz(t.root + 12 + d)), len: 16, vol: t.tone.pad * (mood.ahead < 0 ? 1.25 : 1) });
  // The melody belongs to who is in front, and to the menu.
  if (mood.level === 0 ? n % 8 > 3 : mood.ahead > 0) { const p = t.lead[n % 4]; hit(p, (step, ch) => { const d = parseInt(ch, 16); let len = 2; while (p[step + len / 2] === '-' && len < 8) len += 3; out.push({ step, kind: 'lead', hz: [hz(t.root + 24 + t.scale[d % 7] + 12 * Math.floor(d / 7))], len, vol: mood.level ? .8 : .6 }); }); }
  return out;
}
// How each note is played: the instrument, how loud, where it sits between the ears, and how long it is held.
export interface Hit { id: string; vol: number; pan: number; hz?: number; late?: number; hold?: number }
const KIT: Record<Drum, [vol: number, pan: number]> = { bumbo: [.62, 0], surdo: [.60, 0], caixa: [.26, .08], palma: [.30, -.12], chimbal: [.11, .34], ganza: [.12, -.36], tamborim: [.17, .30], agogo: [.10, -.30], triangulo: [.055, .4], metal: [.13, -.2], tom: [.34, .15] };
export function play(q: Note, th: Theme): Hit[] {
  const v = q.vol * th.gain, d = KIT[q.kind as Drum]; if (d) return [{ id: q.kind, vol: d[0] * v, pan: d[1], hz: q.kind === 'agogo' ? q.step % 8 < 4 ? 880 : 660 : undefined, hold: q.kind === 'triangulo' && q.vol < .7 ? .06 : undefined }];
  if (q.kind === 'bass') return [{ id: 'bass', vol: .44 * v, pan: 0, hz: q.hz![0], hold: q.len }]; if (q.kind === 'pad') return q.hz!.map((hz, i) => ({ id: 'cordas', vol: .075 * v, pan: i % 2 ? .3 : -.3, hz, hold: q.len }));
  if (q.kind === 'lead') { const id = { sine: 'flauta', triangle: 'flauta', square: 'sopro', sawtooth: 'guitarra' }[th.tone.lead as 'sine'], soft = id === 'flauta' ? .10 : id === 'sopro' ? .13 : .12; return [{ id, vol: soft * v, pan: .12, hz: q.hz![0], hold: q.len }]; }
  const k = th.tone.chord; if (k === 'metal') return [{ id: 'guitarra', vol: .15 * v, pan: -.25, hz: q.hz![0] / 2, hold: q.len }, { id: 'guitarra', vol: .15 * v, pan: .25, hz: q.hz![0] / 2 * 1.003, hold: q.len, late: .012 }];
  return q.hz!.map((hz, i) => ({ id: k, vol: (k === 'corda' ? .20 : k === 'sino' ? .075 : .085) * v, pan: -.22 + i * .1, hz, late: k === 'corda' ? i * .011 : 0, hold: k === 'orgao' ? q.len : undefined }));
}
export class Trilha {
  private ctx: BaseAudioContext; private out: GainNode; private lp: BiquadFilterNode; private tool: (id: string) => AudioBuffer | undefined; private id = ''; private next = 0; private step = 0; private n = 0; private notes: Note[] = []; mood: Mood = { level: 0, ahead: 0 };
  constructor(ctx: BaseAudioContext, out: AudioNode, tool: (id: string) => AudioBuffer | undefined) { this.ctx = ctx; this.tool = tool; this.out = ctx.createGain(); this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.lp.Q.value = .4; this.lp.connect(this.out).connect(out); }
  get theme() { return THEMES[this.id]; }
  play(id: string) { if (id === this.id || !THEMES[id]) return; const t = this.ctx.currentTime, was = !!this.id; this.id = id; this.n = this.step = 0; this.next = t + (was ? .5 : .1); this.out.gain.cancelScheduledValues(t); if (was) { this.out.gain.setTargetAtTime(0, t, .12); this.out.gain.setTargetAtTime(1, t + .5, .05); } }
  // Behind in the score the band sounds further away; in the last seconds it opens.
  feel(m: Mood) { if (m.level === this.mood.level && m.ahead === this.mood.ahead) return; this.mood = m; this.lp.frequency.setTargetAtTime(m.level === 0 ? 5200 : m.level === 3 ? 12000 : m.ahead < 0 ? 1700 : 9000, this.ctx.currentTime, .4); }
  // Called often: writes everything that sounds in the next instants.
  tick(ahead = .14) {
    const t = this.theme; if (!t) return; const now = this.ctx.currentTime; if (this.next < now - .4) this.next = now + .05; // the page was asleep
    while (this.next < now + ahead) { if (this.step === 0) this.notes = bar(t, this.n, this.mood); const sixteenth = 15 / t.bpm / (this.mood.level === 3 ? 1.06 : 1), late = this.step % 2 ? (t.swing ?? 0) * sixteenth : 0; for (const q of this.notes) if (q.step === this.step) this.voice(q, this.next + late, sixteenth, t); this.next += sixteenth; if (++this.step === 16) { this.step = 0; this.n++; } }
  }
  private voice(q: Note, t: number, u: number, th: Theme) {
    for (const h of play(q, th)) {
      const b = this.tool(h.id); if (!b) continue; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), at = t + (h.late ?? 0), rate = h.hz ? h.hz / BASE[h.id] : 1; s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(h.vol * (.92 + .16 * Math.random()), at);
      const long = h.hold ? h.hold * (h.hold < .5 ? 1 : u) : 0; if (long) g.gain.setTargetAtTime(0, at + long * .92, h.id === 'cordas' ? .22 : .05); s.connect(g); if (h.pan) { const p = this.ctx.createStereoPanner(); p.pan.value = h.pan; g.connect(p).connect(this.lp); } else g.connect(this.lp); s.start(at); if (long) s.stop(at + long + (h.id === 'cordas' ? 1.4 : .4));
    }
  }
}
