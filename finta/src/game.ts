// One match being played: fixed steps, commands, events, pause and replay tape. The screen only watches.
import { build, type Setup } from './ai/build.ts';
import { STEP_MS } from './sim/field.ts';
import type { Event, Match } from './sim/match.ts';
import { Recorder } from './sim/replay.ts';
import { Training } from './meta/training.ts';
import { input } from './input/input.ts';
import { sound } from './audio/sound.ts';
import { store } from './meta/save.ts';
import { narrator } from './audio/voz.ts';
import type { Scene3, Snap, Stage } from './render/stage.ts';
import { plan, Reel, type Cut, type Frame } from './render/reprise.ts';
import { SHOTS } from './sim/powers.ts';
import { Diary } from './meta/diary.ts';
import { SkillRun } from './meta/skills.ts';
import { First } from './meta/primeira.ts';
import { skillOf } from './data/desafios.ts';
import { peek } from './meta/feats.ts';
import type { Duel } from './net/duelo.ts';

export class Game {
  m: Match; tape: Recorder; before!: Snap; paused = false; over = false; training: Training | null = null; skill: SkillRun | null = null; first: First | null = null; onFeat: (name: string) => void = () => {}; goalCut: Frame[] = []; private told = new Set<string>();
  slow = 1; private last = 0; private left = 0; private resume = 0; private endAt = 0;
  onEvent: (e: Event) => void = () => {}; onEnd: () => void = () => {}; onStep: () => void = () => {};
  onReplay: (on: boolean) => void = () => {}; private reel = new Reel(); replay: { list: Frame[]; at: number; t: number; cuts: Cut[]; cut: number } | null = null; duel: Duel | null = null; // duel: someone waits on the other side of the net
  readonly setup: Setup; readonly note = new Diary(); private stage: Stage;
  constructor(setup: Setup, stage: Stage) {
    this.setup = setup; this.stage = stage; if (!['versus', 'online', 'lab'].includes(setup.mode)) this.slow = store.data.settings.speed || 1; this.m = build(setup); this.tape = new Recorder(setup);
    if (setup.mode === 'training') this.m.scenario = this.training = new Training(this.m);
    if (setup.mode === 'skill' && setup.skill) this.m.scenario = this.skill = new SkillRun(this.m, skillOf(setup.skill));
    if (setup.first) this.m.scenario = this.first = new First(this.m);
    stage.reset(); stage.dress('player', setup.me.look); stage.dress('bot', setup.foe.look); this.snap(); input.clear(); input.playing = true; input.versus = setup.mode === 'versus';
  }
  private snap(m = this.m) { const { player: p, bot: b, ball: o } = m; this.before = { player: { x: p.x, y: p.y, frame: p.frame }, bot: { x: b.x, y: b.y, frame: b.frame }, ball: { x: o.x, y: o.y } }; }
  pause(on: boolean, now = performance.now()) { if (this.over || this.paused === on) return; this.paused = on; input.clear(); input.playing = !on; if (!on) this.resume = this.m.phase === 'play' && !this.duel ? now + 700 : 0; }
  get resuming() { return this.resume > 0; }
  // Runs the physics that this frame owes and draws between the last two steps.
  frame(now: number) {
    const dt = this.last ? Math.min(100, now - this.last) : 0; this.last = now;
    if (this.resume && now >= this.resume) this.resume = 0;
    if (this.replay) { if (!this.paused) this.rewind(dt); if (this.replay) return this.draw(now); }
    if ((!this.paused || this.duel) && !this.resume && !this.over) {
      this.rate = this.tempo(dt); this.left += dt * this.slow * this.rate;
      while (this.left >= STEP_MS - 1e-6 && !this.over && !this.replay) { this.left -= STEP_MS; this.step(); }
      const b = this.m.ball, near = Math.abs(b.x - 560) / 490; sound.excite(this.m.live ? Math.min(1, .2 + .55 * near ** 3 + .35 * near * Math.max(0, b.vx * Math.sign(b.x - 560)) / 14) : this.over ? .1 : .3); this.listen();
    }
    if (this.endAt && !this.replay && now >= this.endAt) { this.endAt = 0; input.playing = false; this.onEnd(); return; }
    this.draw(now);
  }
  // The time of the picture. It only bends when nobody could be playing: the frozen touch of a power, the ball already in. The steps are the same, only slower to come.
  private rate = 1; private bend: { hold: number; rate: number; ramp: number; t: number } | null = null;
  private get film() { const s = store.data.settings; return s.zoom && !s.still && !this.first && !['lab', 'skill', 'training'].includes(this.setup.mode); }
  private get slows() { return this.film && !this.duel; }
  private tempo(dt: number) { const b = this.bend; if (!b) return 1; b.t += dt; const k = (b.t - b.hold) / b.ramp; if (k >= 1) { this.bend = null; sound.bend(0); return 1; } return k <= 0 ? b.rate : b.rate + (1 - b.rate) * k * k * (3 - 2 * k); }
  private warp(e: Event) {
    if (!this.slows) return; const m = this.m, to = (hold: number, rate: number, ramp: number, deep = 0) => { this.bend = { hold, rate, ramp, t: 0 }; sound.bend(deep); };
    if (e.type === 'goal' && m.phase === 'goal') { if (Math.max(m.score.player, m.score.bot) >= m.rules.goals) to(820, .22, 520); else to(460, .28, 400); }
    else if ((e.type === 'hit' || e.type === 'testada') && m.powers.freeze > 5 && m.powers.flight?.side === e.side) to(8 * STEP_MS / .26, .26, 240, 1);
    else if (e.type === 'power' && !SHOTS.includes(e.what ?? '') && m.live) to(240, .32, 220, .6);
  }
  // The band follows the match: pressure near a goal lasts a little, the last ten seconds stay.
  private hot = 0; private listen() { const m = this.m, solo = m.rules.solo || this.setup.mode === 'lab', end = !solo && m.live && m.timer <= 10; if (m.live && Math.abs(m.ball.x - 560) > 330) this.hot = m.now + 150; sound.feel({ level: solo ? 1 : end ? 3 : m.now < this.hot || m.phase === 'goal' ? 2 : 1, ahead: solo ? 1 : Math.sign(m.score.player - m.score.bot) * (this.duel?.me === 'bot' ? -1 : 1) }); }
  private narrate(list: Event[]) { const s = this.setup; if (['training', 'lab', 'skill'].includes(s.mode)) return; const n = this.note.saves; for (const e of list) { narrator.hear(e, this.m, s.me.name, s.foe.name, e.type === 'goal' && e.side === 'player' && !!this.note.goals[this.note.goals.length - 1]?.lob); } if (this.m.live && this.m.timer === 10 && this.m.clock % 60 === 0) narrator.tell('dez', s.me.name, s.foe.name); if (n > this.kept) { this.kept = n; narrator.tell('defesa', s.me.name, s.foe.name); } } private kept = 0;
  step() {
    this.snap(); if (this.duel) { const l = this.duel.step(this.paused ? 0 : input.take(0)); if (l) this.tell(l, this.duel.done && !this.over); return; }
    const a = input.take(0), b = this.setup.mode === 'versus' ? input.take(1) : 0; this.tape.add(a, b);
    const list = this.m.step({ player: a, bot: b }); if (this.m.live) for (const side of ['player', 'bot'] as const) sound.walk(this.m[side], side, this.m.surface.id); this.tell(list, this.m.phase === 'over' && !this.over);
  }
  // What one step produced goes to the screen, the sound, the diary and the replay.
  private tell(list: Event[], over: boolean) {
    if (list.length) { this.stage.hear(list, this.m); for (const e of list) { sound.hear(e); this.feel(e); this.warp(e); this.onEvent(e); } }
    this.note.see(this.m, list); this.narrate(list); this.reel.add(this.m, list); if (list.some(e => e.type === 'kickoff' || e.type === 'end') && this.note.goals[this.note.goals.length - 1]?.mine) { const c = this.reel.cut(108, 62); if (c.length) this.goalCut = c; }
    if (!['skill', 'training', 'lab', 'versus', 'online'].includes(this.setup.mode) && list.some(e => ['goal', 'power', 'hit', 'header', 'testada', 'body', 'end'].includes(e.type))) for (const f of peek(this.note, this.told)) this.onFeat(f.name); this.onStep(); if (over) { this.over = true; this.endAt = performance.now() + 500; }
    if (over || list.some(e => e.type === 'kickoff')) { const cut = store.data.settings.replay && !this.duel && !this.training && !['lab', 'skill', 'online'].includes(this.setup.mode) ? this.reel.cut() : []; this.reel.clear(); if (cut.length) { this.play(cut); this.left = 0; this.stage.cut(); input.clear(); this.onReplay(true); } }
  }
  private play(list: Frame[]) { const cuts = plan(list); this.replay = { list, at: cuts[0].from, t: 0, cuts, cut: 0 }; this.bend = null; this.rate = cuts[0].speed; this.snap(list[cuts[0].from].m); sound.bend(.45); }
  // Slow, and almost still at the touch and at the line. Any button skips it.
  private rewind(dt: number) {
    const r = this.replay!; r.t += dt; { const c = r.cuts[r.cut], v = !this.film ? .5 : r.at >= c.slow[0] && r.at < c.slow[1] ? .2 : c.speed; this.rate += (v - this.rate) * (1 - Math.exp(-dt / 45)); } this.left += dt * this.rate; const skip = !this.filming && r.t > 350 && !!input.take(0); if (skip) return this.stopReplay();
    while (this.left >= STEP_MS && this.replay) { this.left -= STEP_MS; if (++r.at >= r.cuts[r.cut].to) { const was = r.at; if (++r.cut >= r.cuts.length) return this.stopReplay(); r.at = r.cuts[r.cut].from; if (r.at !== was) { this.stage.cut(); this.snap(r.list[r.at].m); continue; } } this.snap(r.list[Math.max(0, r.at - 1)].m); const f = r.list[r.at]; if (f.events.length) { this.stage.hear(f.events, f.m); for (const e of f.events) if (['hit', 'header', 'testada', 'post', 'goal'].includes(e.type)) sound.hear(e, .45); } }
  }
  // Plays the last goal once more for the camera of the clip.
  private filming = false; get cutScore(): [number, number] { const s = this.goalCut[this.goalCut.length - 1].m.score; return [s.player, s.bot]; }
  refilm() { this.filming = true; this.onEnd = this.onReplay = () => {}; this.endAt = 0; this.last = 0; this.left = 0; this.stage.dress('player', this.setup.me.look); this.stage.dress('bot', this.setup.foe.look); this.stage.cut(); this.play(this.goalCut); }
  stopReplay() { if (!this.replay) return; this.replay = null; this.left = 0; this.rate = 1; sound.bend(0); this.snap(); this.stage.cut(); input.clear(); if (this.over) this.endAt = performance.now() + 120; this.onReplay(false); }
  private feel(e: Event) { if (e.type === 'testada' && e.side === (this.duel?.me ?? 'player')) input.rumble(.45 + e.force * .4, 90); if (e.type === 'hit' && e.side === (this.duel?.me ?? 'player')) input.rumble(.3 + e.force * .4, 70); if (e.type === 'goal') input.rumble(.9, 260); if (e.type === 'post') input.rumble(e.force * .6, 90); }
  draw(now: number) {
    const s = store.data.settings, r = this.replay, m = r ? r.list[r.at].m : this.m, k: Scene3 = { m, cut: r?.cuts[r.cut], index: r?.cut, film: this.film, slow: this.slows, rate: this.paused ? 1 : this.rate, high: s.vision === 'contrast', zoomOn: s.zoom, before: this.before, blend: m.powers.freeze || m.phase === 'count' || this.over && !r ? 1 : Math.min(1, this.left / STEP_MS), names: { player: this.setup.me.name, bot: this.setup.foe.name }, still: s.still, shakeOn: s.shake, mark: this.training?.mark, skill: this.skill };
    this.stage.match(now, k);
  }
  // The laboratory changes the rules while the match runs.
  close() { sound.bend(0); if (!this.over) narrator.stop(); this.over = true; input.playing = false; input.versus = false; input.clear(); }
}
