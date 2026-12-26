// Live engine: master, effects and stands. Everything comes from voices.ts.
import { studio } from './voices.ts';
import { Trilha, type Mood } from './trilha.ts';
import { AIR } from '../data/temas.ts';
import { store } from '../meta/save.ts';
import type { Event } from '../sim/match.ts';

// One impact makes one sound: a ball resting on a bar touches it on every step.
const GAP: Record<string, number> = { hover: .08, header: .09, body: .14, post: .09, deck: .12, bounce: .06, skid: .16, push: .3, barrier: .1 };
class Sound {
  ctx: AudioContext | null = null; master!: GainNode; effects!: GainNode; crowd!: GainNode; musicBus!: GainNode; room!: ReturnType<typeof studio>;
  private hum!: GainNode; private last: Record<string, number> = {}; private mood = 0; private moodAt = 0;
  get audible() { return !store.data.settings.muted && !document.hidden; }
  sync = () => {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = store.data.settings; // squared: the slider follows the ear
    this.master.gain.setTargetAtTime(this.audible ? .9 * s.volume ** 2 : 0, t, .02); const low = this.ducked ? .45 : 1; this.crowd.gain.setTargetAtTime(s.crowd ** 2 * low, t, .08); this.musicBus.gain.setTargetAtTime(s.music ** 2 * 1.5 * low, t, .08);
  };
  // The voice of the narrator pushes the rest down while it speaks.
  private ducked = false; duck(on: boolean) { if (on !== this.ducked) { this.ducked = on; this.sync(); } }
  // The place: its theme, the air around the pitch and how full the stands are.
  private band: Trilha | null = null; private air: { f: BiquadFilterNode; g: GainNode; l: OscillatorNode; d: GainNode } | null = null; private where = 'terrao'; private mind: Mood = { level: 0, ahead: 0 }; private full = 1;
  place(id: string) { this.where = id; const a = AIR[id]; if (!this.ctx || !a || !this.air) return; const t = this.ctx.currentTime; this.full = a.crowd; this.air.f.frequency.setTargetAtTime(a.hz, t, .3); this.air.f.Q.setTargetAtTime(a.q, t, .3); this.air.g.gain.setTargetAtTime(a.gain, t, .4); this.air.d.gain.setTargetAtTime(a.gain * .55, t, .4); this.air.l.frequency.setTargetAtTime(a.swell, t, .3); this.band!.play(id); }
  feel(m: Mood) { this.mind = m; this.band?.feel(m); }
  tick() { if (this.ctx?.state === 'running' && this.audible && store.data.settings.music) this.band?.tick(document.hidden ? 1.2 : .16); }
  init = () => {
    if (store.data.settings.muted || !window.AudioContext) return;
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext(); this.master = ctx.createGain(); this.effects = ctx.createGain(); this.crowd = ctx.createGain(); this.hum = ctx.createGain(); this.musicBus = ctx.createGain();
      this.master.gain.value = 0; this.hum.gain.value = .05; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16;
      for (const g of [this.effects, this.crowd, this.musicBus]) g.connect(this.master); this.master.connect(lim).connect(ctx.destination); this.room = studio(ctx, this.effects);
      // The stands: two bands of the same noise. excite() raises them when the ball is near a goal.
      for (const [hz, q, rate] of [[430, 1.1, .82], [980, 1.5, 1]]) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = this.room.noise; s.loop = true; s.playbackRate.value = rate; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; s.connect(f).connect(this.hum); s.start(); }
      const swell = ctx.createOscillator(), depth = ctx.createGain(); swell.frequency.value = .17; depth.gain.value = .012; swell.connect(depth).connect(this.hum.gain); swell.start(); this.hum.connect(this.crowd);
      { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); s.buffer = this.room.noise; s.loop = true; f.type = 'bandpass'; g.gain.value = 0; d.gain.value = 0; l.connect(d).connect(g.gain); l.start(); s.connect(f).connect(g).connect(this.crowd); s.start(); this.air = { f, g, l, d }; }
      this.band = new Trilha(ctx, this.musicBus, this.room.noise); this.band.feel(this.mind); this.place(this.where);
    }
    this.sync(); if (this.ctx.state === 'suspended') void this.ctx.resume();
  };
  // What is being heard, for the goal clip.
  private ear: MediaStreamAudioDestinationNode | null = null; stream(): MediaStream | null { if (!this.ctx || !this.audible) return null; if (!this.ear) { this.ear = this.ctx.createMediaStreamDestination(); this.master.connect(this.ear); } return this.ear.stream; }
  start() { for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, this.init, true); document.addEventListener('visibilitychange', this.sync); }
  play(id: string, level = 1) {
    if (!this.ctx || !this.audible || !this.room.BANK[id]) return; const t = this.ctx.currentTime;
    if (GAP[id] && t - (this.last[id] ?? -1) < GAP[id]) return; this.last[id] = t; this.room.BANK[id](Math.max(.15, Math.min(1, level)) * this.hush);
  }
  // 0 is an empty night, 1 is a ball on the goal line.
  excite(v: number) { if (!this.ctx) return; const t = this.ctx.currentTime; if (Math.abs(v - this.mood) < .04 || t - this.moodAt < .15) return; this.mood = v; this.moodAt = t; this.hum.gain.setTargetAtTime((.05 + .17 * v) * this.full, t, v > .5 ? .18 : .6); }
  // Events of the match, heard from the side of the player.
  private hush = 1;
  hear(e: Event, hush = 1) { this.hush = hush; this.tell(e); this.hush = 1; }
  private tell(e: Event) {
    const mine = e.side === 'player';
    switch (e.type) {
      case 'aviso': return this.play(e.what === 'vento' ? 'sino' : 'presagio'); case 'onda': return this.play(e.what === 'vento' ? 'trem' : 'pulso'); case 'calma': return;
      case 'swing': return this.play('air'); case 'power': this.play(mine ? 'power' : 'stolen', .7); return this.play('poder_' + e.what); case 'suffer': return; case 'shot': return this.play('poder_' + e.what);
      case 'bounce': return this.play(e.what && e.what !== 'quadra' ? 'piso_' + e.what : 'bounce', e.force); case 'goal': return this.play(mine ? 'goal' : 'conceded');
      case 'count': return this.play(e.what === '0' ? 'tick' : 'count'); case 'pass': return this.play('save'); case 'miss': return this.play('back'); case 'clash': return this.play('body', 1);
      case 'nod': return this.play('nod'); case 'testada': return this.play('testada', Math.min(1.1, .6 + e.force * .45 + (e.what?.startsWith('peixinho') ? .15 : 0)));
      case 'hit': return this.play('hit', Math.min(1, .55 + e.force * .45));
      default: this.play(e.type, e.force);
    }
  }
}
export const sound = new Sound();
