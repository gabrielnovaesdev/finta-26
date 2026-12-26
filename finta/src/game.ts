// One match being played: fixed steps, commands, events, pause and replay tape. The screen only watches.
import { build, type Setup } from './ai/build.ts';
import { STEP_MS } from './sim/field.ts';
import type { Event, Match } from './sim/match.ts';
import { Recorder } from './sim/replay.ts';
import { Training } from './meta/training.ts';
import { input } from './input/input.ts';
import { sound } from './audio/sound.ts';
import { store } from './meta/save.ts';
import type { Scene3, Snap, Stage } from './render/stage.ts';

export class Game {
  m: Match; tape: Recorder; before!: Snap; paused = false; over = false; training: Training | null = null;
  slow = 1; private last = 0; private left = 0; private resume = 0; private endAt = 0;
  onEvent: (e: Event) => void = () => {}; onEnd: () => void = () => {}; onStep: () => void = () => {};
  readonly setup: Setup; private stage: Stage;
  constructor(setup: Setup, stage: Stage) {
    this.setup = setup; this.stage = stage; this.m = build(setup); this.tape = new Recorder(setup);
    if (setup.mode === 'training') this.m.scenario = this.training = new Training(this.m);
    stage.reset(); stage.dress('player', setup.me.look); stage.dress('bot', setup.foe.look); this.snap(); input.clear(); input.playing = true; input.versus = setup.mode === 'versus';
  }
  private snap() { const { player: p, bot: b, ball: o } = this.m; this.before = { player: { x: p.x, y: p.y, frame: p.frame }, bot: { x: b.x, y: b.y, frame: b.frame }, ball: { x: o.x, y: o.y } }; }
  pause(on: boolean, now = performance.now()) { if (this.over || this.paused === on) return; this.paused = on; input.clear(); input.playing = !on; if (!on) this.resume = this.m.phase === 'play' ? now + 700 : 0; }
  get resuming() { return this.resume > 0; }
  // Runs the physics that this frame owes and draws between the last two steps.
  frame(now: number) {
    const dt = this.last ? Math.min(100, now - this.last) : 0; this.last = now;
    if (this.resume && now >= this.resume) this.resume = 0;
    if (!this.paused && !this.resume && !this.over) {
      this.left += dt * this.slow;
      while (this.left >= STEP_MS - 1e-6 && !this.over) { this.left -= STEP_MS; this.step(); }
      const b = this.m.ball, near = Math.abs(b.x - 560) / 490; sound.excite(this.m.live ? Math.min(1, .2 + .55 * near ** 3 + .35 * near * Math.max(0, b.vx * Math.sign(b.x - 560)) / 14) : this.over ? .1 : .3);
    }
    if (this.endAt && now >= this.endAt) { this.endAt = 0; input.playing = false; this.onEnd(); return; }
    this.draw(now);
  }
  step() {
    this.snap(); const a = input.take(0), b = this.setup.mode === 'versus' ? input.take(1) : 0; this.tape.add(a, b);
    const list = this.m.step({ player: a, bot: b }); if (list.length) { this.stage.hear(list, this.m); for (const e of list) { sound.hear(e); this.feel(e); this.onEvent(e); } }
    this.onStep(); if (this.m.phase === 'over' && !this.over) { this.over = true; this.endAt = performance.now() + 500; }
  }
  private feel(e: Event) { if (e.type === 'hit' && e.side === 'player') input.rumble(.3 + e.force * .4, 70); if (e.type === 'goal') input.rumble(.9, 260); if (e.type === 'post') input.rumble(e.force * .6, 90); }
  draw(now: number) {
    const s = store.data.settings, k: Scene3 = { m: this.m, before: this.before, blend: this.m.powers.freeze || this.m.phase === 'count' || this.over ? 1 : Math.min(1, this.left / STEP_MS), names: { player: this.setup.me.name, bot: this.setup.foe.name }, still: s.still, shakeOn: s.shake, mark: this.training?.mark };
    this.stage.match(now, k);
  }
  // The laboratory changes the rules while the match runs.
  close() { this.over = true; input.playing = false; input.versus = false; input.clear(); }
}
