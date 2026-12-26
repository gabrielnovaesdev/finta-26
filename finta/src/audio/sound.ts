// Live engine. The sounds are made once by oficina.ts; here they are played where they happen, as hard as they happen, in the echo of the place.
import { SOUNDS, type Clip } from './oficina.ts';
import { Trilha, type Mood } from './trilha.ts';
import { AIR } from '../data/temas.ts';
import { store } from '../meta/save.ts';
import { W } from '../sim/field.ts';
import type { Event } from '../sim/match.ts';

// One impact makes one sound: a ball resting on a bar touches it on every step.
const GAP: Record<string, number> = { hover: .08, header: .09, body: .14, post: .09, deck: .12, bounce: .06, skid: .16, push: .3, barrier: .1, uuh: 3.5, palmas: 2.5, slide: .3, land: .12 };
// What the rest of the game asks for, by its own names.
const SAME: Record<string, string> = { goal: 'gol', conceded: 'sofrido', pass: 'level', hop: 'jump' };
const NOWHERE = new Set(['count', 'tick', 'start', 'end', 'goal', 'aviso', 'onda', 'pass', 'miss']);
class Sound {
  ctx: AudioContext | null = null; out!: DynamicsCompressorNode; master!: GainNode; effects!: GainNode; crowd!: GainNode; musicBus!: GainNode; private send!: GainNode; private hall!: ConvolverNode;
  private bank = new Map<string, AudioBuffer>(); private last: Record<string, number> = {}; private take: Record<string, number> = {}; private mood = 0; private moodAt = 0; ready = false;
  get audible() { return !store.data.settings.muted && !document.hidden; }
  sync = () => {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = store.data.settings; // squared: the slider follows the ear
    this.master.gain.setTargetAtTime(this.audible ? .95 * s.volume ** 2 : 0, t, .02); const low = this.ducked ? .5 : 1; this.crowd.gain.setTargetAtTime(s.crowd ** 2 * 2.7 * low, t, .08); this.musicBus.gain.setTargetAtTime(s.music ** 2 * 1.5 * low, t, .08);
  };
  // The voice of the narrator pushes the rest down while it speaks.
  private ducked = false; duck(on: boolean) { if (on !== this.ducked) { this.ducked = on; this.sync(); } }
  // The place: its theme, its echo, the air around the pitch and how full the stands are.
  private band: Trilha | null = null; private air: { f: BiquadFilterNode; g: GainNode; l: OscillatorNode; d: GainNode } | null = null; private hum: { g: GainNode; f: BiquadFilterNode } | null = null; private where = 'terrao'; private mind: Mood = { level: 0, ahead: 0 }; private full = 1;
  place(id: string) { this.where = id; this.hear_room(); const a = AIR[id]; if (!this.ctx || !a || !this.air) return; const t = this.ctx.currentTime; this.full = a.crowd; this.air.f.frequency.setTargetAtTime(a.hz, t, .3); this.air.f.Q.setTargetAtTime(a.q, t, .3); this.air.l.frequency.setTargetAtTime(a.swell, t, .3); this.breathe(); this.band!.play(id); }
  // An echo only works at the rate of the sound card, so it is brought to it the first time.
  private heard = ''; private fitted = new Map<string, AudioBuffer>(); private hear_room() {
    if (!this.ctx) return; let id = this.mind.level ? this.where : 'camarim'; if (!this.bank.has('echo:' + id)) id = 'camarim'; const e = this.bank.get('echo:' + id); if (!e || id === this.heard) return; let b = this.fitted.get(id);
    if (!b) { const k = e.sampleRate / this.ctx.sampleRate, n = Math.floor(e.length / k) - 2; b = this.ctx.createBuffer(e.numberOfChannels, Math.max(1, n), this.ctx.sampleRate); for (let c = 0; c < e.numberOfChannels; c++) { const x = e.getChannelData(c), y = b.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p); y[i] = (x[j] + (x[j + 1] - x[j]) * (p - j)) * Math.sqrt(k); } } this.fitted.set(id, b); }
    this.heard = id; this.hall.buffer = b;
  }
  // In the menus the stands are empty; in the match they breathe with the ball.
  private breathe(fast = .6) { if (!this.ctx || !this.hum || !this.air) return; const t = this.ctx.currentTime, on = this.mind.level ? 1 : 0, a = AIR[this.where], v = this.mood; this.hum.g.gain.setTargetAtTime(on * (.16 + .62 * v) * this.full, t, on ? fast : .8); this.hum.f.frequency.setTargetAtTime(700 + 3600 * v, t, fast); this.air.g.gain.setTargetAtTime(on * (a?.gain ?? 0) * .37, t, .5); this.air.d.gain.setTargetAtTime(on * (a?.gain ?? 0) * .2, t, .5); }
  feel(m: Mood) { const turn = !m.level !== !this.mind.level; this.mind = m; this.band?.feel(m); if (turn) { this.mood = 0; this.hear_room(); this.breathe(); } }
  tick() { if (this.ctx?.state !== 'running' || !this.audible) return; if (store.data.settings.music) this.band?.tick(document.hidden ? 1.2 : .16); this.sing(); }
  // Now and then, when the game is calm and there is a crowd, the stands sing.
  private song = 0; private sing() { const t = this.ctx!.currentTime; if (this.mind.level !== 1) { this.song = Math.max(this.song, t + 14); return; } if (t > this.song && this.mood < .4 && this.full > .7) { this.song = t + 38 + 30 * Math.random(); this.play('canto', .34 * this.full); } }
  // While the picture slows down the stands and the band go far away, and the touch is left alone. 0 is now, 1 is the farthest.
  private fog: BiquadFilterNode | null = null; bend(deep: number) { if (this.fog) this.fog.frequency.setTargetAtTime(20000 * .024 ** deep, this.ctx!.currentTime, deep ? .035 : .16); }
  init = () => {
    if (store.data.settings.muted || !window.AudioContext) return;
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext(), gain = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g; }; this.master = gain(0); this.effects = gain(1); this.crowd = gain(0); this.musicBus = gain(0); this.send = gain(1);
      // Two steps at the end: one that holds the body of the mix together, one that stops the peaks.
      const glue = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor(); glue.threshold.value = -20; glue.knee.value = 14; glue.ratio.value = 2.4; glue.attack.value = .014; glue.release.value = .22; lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 18; lim.attack.value = .001; lim.release.value = .09;
      this.hall = ctx.createConvolver(); this.hall.normalize = false; const back = gain(.8); this.send.connect(this.hall).connect(back).connect(this.master); this.fog = ctx.createBiquadFilter(); this.fog.type = 'lowpass'; this.fog.frequency.value = 20000; this.fog.Q.value = .3; this.effects.connect(this.master); for (const g of [this.crowd, this.musicBus]) g.connect(this.fog); this.fog.connect(this.master); this.master.connect(glue).connect(lim).connect(ctx.destination); this.out = lim; const band = gain(.10); this.musicBus.connect(band).connect(this.send);
      { const n = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = n.getChannelData(0); let seed = 9241; for (let i = 0; i < d.length; i++) d[i] = (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0), l = ctx.createOscillator(), depth = gain(0); s.buffer = n; s.loop = true; f.type = 'bandpass'; l.connect(depth).connect(g.gain); l.start(); s.connect(f).connect(g).connect(this.crowd); s.start(); this.air = { f, g, l, d: depth }; }
      const g = gain(0), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .4; f.connect(g).connect(this.crowd); this.hum = { g, f }; this.stands();
      this.band = new Trilha(ctx, this.musicBus, id => this.bank.get('band:' + id)); this.band.feel(this.mind); this.place(this.where);
    }
    this.sync(); if (this.ctx.state === 'suspended') void this.ctx.resume();
  };
  // The same crowd twice, a little apart in time and pitch: it never repeats itself.
  private seated = false; private stands() { const b = this.bank.get('murmurio:0'); if (!b || !this.ctx || !this.hum || this.seated) return; this.seated = true; for (const [rate, at] of [[1, 0], [.89, 4.1]]) { const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(this.hum.f); s.start(0, at); } }
  // What is being heard, for the goal clip.
  private ear: MediaStreamAudioDestinationNode | null = null; stream(): MediaStream | null { if (!this.ctx || !this.audible) return null; if (!this.ear) { this.ear = this.ctx.createMediaStreamDestination(); this.out.connect(this.ear); } return this.ear.stream; }
  start() {
    for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, this.init, true); document.addEventListener('visibilitychange', this.sync); if (!window.AudioBuffer) return;
    const w = new Worker(new URL('./forja.ts', import.meta.url), { type: 'module' }); w.onerror = e => console.warn('som', e.message);
    w.onmessage = (e: MessageEvent<(Clip & { kind: string; id: string; take: number }) | null>) => { const m = e.data; if (!m) { this.ready = true; return; } const b = new AudioBuffer({ length: m.l.length, sampleRate: m.rate, numberOfChannels: m.r ? 2 : 1 }); b.copyToChannel(m.l as Float32Array<ArrayBuffer>, 0); if (m.r) b.copyToChannel(m.r as Float32Array<ArrayBuffer>, 1); this.bank.set(m.kind === 'sound' ? m.id + ':' + m.take : m.kind + ':' + m.id, b); if (m.kind === 'echo') this.hear_room(); if (m.id === 'murmurio') this.stands(); };
  }
  // level: how hard. pan: where on the screen, -1 to 1. A soft touch is not only quieter, it is duller.
  play(name: string, level = 1, pan = 0, late = 0) {
    const id = SAME[name] ?? name, s = SOUNDS[id]; if (!this.ctx || !this.audible || !s) return; const t = this.ctx.currentTime; if (GAP[id] && t - (this.last[id] ?? -9) < GAP[id]) return;
    let k = Math.floor(Math.random() * s.n); if (s.n > 1 && k === this.take[id]) k = (k + 1) % s.n; const b = this.bank.get(id + ':' + k) ?? this.bank.get(id + ':0'); if (!b) return; this.last[id] = t; this.take[id] = k;
    const v = Math.max(.12, Math.min(1.15, level)), src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = b; src.playbackRate.value = 1 + (s.loose ?? 0) * (2 * Math.random() - 1); g.gain.value = s.gain * v ** 1.25 * this.hush; let from: AudioNode = src;
    if (s.loose && s.bus !== 'ui' && v < .85) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 13000 * v ** 1.6; f.Q.value = .3; from = from.connect(f); } from = from.connect(g); if (pan) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan * .7)); from = from.connect(p); }
    from.connect(s.bus === 'crowd' ? this.crowd : this.effects); if (s.send) { const e = this.ctx.createGain(); e.gain.value = s.send; from.connect(e).connect(this.send); } src.start(t + late);
  }
  // 0 is an empty night, 1 is a ball on the goal line.
  excite(v: number) { if (!this.ctx) return; const t = this.ctx.currentTime; if (Math.abs(v - this.mood) < .04 || t - this.moodAt < .15) return; this.mood = v; this.moodAt = t; this.breathe(v > .5 ? .2 : .7); }
  // Feet: one step for each stride that was run.
  private run = { player: 0, bot: 0 }; walk(c: { x: number; vx: number; width: number; isGrounded: boolean }, side: 'player' | 'bot', floor: string) { if (!c.isGrounded || Math.abs(c.vx) < .8) { this.run[side] = 34; return; } if ((this.run[side] += Math.abs(c.vx)) < 62) return; this.run[side] = 0; this.play('passo_' + (SOUNDS['passo_' + floor] ? floor : 'concreto'), side === 'player' ? .9 : .6, (c.x + c.width / 2) / W * 2 - 1); }
  // Events of the match, heard from the side of the player.
  private hush = 1;
  hear(e: Event, hush = 1) { this.hush = hush; this.tell(e); this.hush = 1; }
  private tell(e: Event) {
    const mine = e.side === 'player', pan = NOWHERE.has(e.type) || !e.x ? 0 : Math.max(-1, Math.min(1, e.x / W * 2 - 1)), play = (id: string, k = 1) => this.play(id, k, pan), stands = (id: string, k: number, late = 0) => this.play(id, k * Math.min(1.1, .45 + .6 * this.full), 0, late);
    switch (e.type) {
      case 'aviso': return play(e.what === 'vento' ? 'sino' : 'presagio'); case 'onda': return play(e.what === 'vento' ? 'trem' : 'pulso'); case 'calma': case 'suffer': case 'kickoff': case 'spawn': return;
      case 'swing': return play('air', .7); case 'power': play(mine ? 'power' : 'stolen', .7); return play('poder_' + e.what); case 'shot': return play('poder_' + e.what);
      case 'bounce': return play(SOUNDS['piso_' + e.what] ? 'piso_' + e.what : 'bounce', .25 + .8 * Math.min(1, e.force));
      case 'goal': this.play('rede', 1, mine ? .8 : -.8); this.play(mine ? 'gol' : 'sofrido', mine ? .9 : .8); if (mine) { stands('explosao', 1.1); return stands('palmas', .7, 3.2); } stands('explosao', .34); return stands('lamento', 1, .1);
      case 'count': return play(e.what === '0' ? 'tick' : 'count', e.what === '0' ? 1 : .8); case 'tick': return play('relogio'); case 'start': stands('palmas', .55); return play('start'); case 'end': stands('explosao', .4, .5); return play('end');
      case 'pass': return play('save'); case 'miss': return play('back'); case 'clash': return play('body', 1); case 'post': play('post', .35 + .75 * e.force); if (e.force > .4) stands('uuh', .6 + .5 * e.force, .09); return;
      case 'nod': return play('nod'); case 'testada': if (e.what?.startsWith('peixinho')) stands('uuh', .5, .12); return play('testada', Math.min(1.1, .6 + e.force * .45 + (e.what?.startsWith('peixinho') ? .15 : 0)));
      case 'hit': return e.force > .86 ? play('chutaco', .75 + .3 * e.force) : play('hit', Math.min(1, .5 + e.force * .55));
      default: play(e.type, e.force);
    }
  }
}
export const sound = new Sound();
