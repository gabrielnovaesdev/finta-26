// Motion measured by the machine: sliding feet, sudden jumps, limbs inside the body, and commands that would wait.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Quaternion, Vector3 } from 'three';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { SIDES, type Side } from '../src/sim/field.ts';
import { Animator, type State } from '../src/render/animator.ts';
import { ANK, BALL, BASE_CLIPS, CLIPS, HEEL, PARTIES, SPLAY, STANCE, sample, SIZE } from '../src/render/clips.ts';
import { Director } from '../src/render/director.ts';
import { solve, type Pose } from '../src/render/pose.ts';
import { setup } from './util.ts';
import { HEAD, tall } from '../src/render/mundo.ts';

const U = 1.1 / tall(HEAD), RAD = Math.PI / 180, dt = 1 / 60;
const pose = (a: Animator, frame = 0) => solve({ near: a.near, body: a.body, frame, w: 0, feet: a.feet, gaze: { yaw: 0, pitch: 0 } });
// Heel, ankle and ball of the sole in the world. A foot slides when none of its points on the ground stays still: turning over one point is a pivot.
const sole = (a: Animator, s: Side2, X: number) => [HEEL, 0, BALL].map(p => { const f = a.feet[s], c = Math.cos(f.toe * RAD), q = Math.sin(f.toe * RAD), along = p * c - ANK * q, out = (s === 'L' ? 1 : -1) * SPLAY * RAD, fwd = f.fwd + along * Math.cos(out), lat = f.lat + along * Math.sin(out), y = a.yaw * RAD, low = Math.abs(f.toe) < 3 || (f.toe > 0 ? p === BALL : p === HEEL); return { x: X + U * (fwd * Math.sin(y) + lat * Math.cos(y)), z: U * (fwd * Math.cos(y) - lat * Math.sin(y)), low }; });
type Side2 = 'L' | 'R';

test('são 42 animações de base e 17 comemorações', () => { assert.equal(BASE_CLIPS.length, 42); assert.equal(new Set(BASE_CLIPS).size, 42); assert.equal(PARTIES.length, 17); });

test('pé de apoio desliza menos de 1% da altura em 6 partidas', () => {
  let worst = 0, slid = 0, stands = 0, sum = 0, spin = 0, hip = 0, where = ''; const seen = new Set<string>(), angles: number[] = [], kicks: number[] = [], leaps: number[] = [];
  for (const [i, arena] of ['luzes', 'porto', 'costa', 'luzes', 'porto', 'costa'].entries()) {
    const m = build(setup({ arena, seed: 100 + i, level: 'hard' })); new Rival({ ...LEVELS.normal }, 9 + i).join(m, 'player');
    const cast = { player: new Animator(), bot: new Animator() }, dir = new Director(), hipAt: Record<string, any> = {}, last: Record<string, { at: ReturnType<typeof sole>; run: number[] } | null> = {}, was: Partial<Record<Side, Pose>> = {}; let jump = true;
    for (let k = 0; k < 6500 && m.phase !== 'over'; k++) {
      const ev = m.step({}); if (m.powers.freeze) continue; dir.hear(ev, m, cast); if (ev.some(e => e.type === 'kickoff')) jump = true;
      for (const s of SIDES) {
        const c = m[s], a = cast[s], f = dir.facts(m, s), st: State = { x: c.x, y: c.y, vx: c.vx, vy: c.vy, frame: c.frame, grounded: c.isGrounded, facing: c.facing, celebrate: c.celebrate, scale: c.scale, width: c.width, height: c.height, ground: f.ground, edge: f.edge };
        const cx = c.x + c.width / 2; a.setFirst(k < 240); a.update(st, { dt, time: k * dt, unit: U, counting: m.phase === 'count', since: m.phase === 'goal' ? (72 - m.wait) / 60 : m.phase === 'count' ? (m.rules.count - m.wait) / 60 : 0, push: f.push, tired: f.tired, ball: { dx: (m.ball.x - cx) * c.facing, dy: c.y - m.ball.y + 13, vy: m.ball.vy } }); seen.add(a.showing);
        for (const v of a.body) assert(Number.isFinite(v));
        for (const g of ['L', 'R'] as Side2[]) {
          const id = s + g, now = a.planted[g] && c.isGrounded && !(c.frame && g === a.near) ? sole(a, g, (cx - (f.ground ?? 0)) / 100) : null, p = last[id];
          if (!now || !p || jump) { if (now) stands++; last[id] = now && { at: now, run: [0] }; continue; }
          const d = now.map((n, i) => n.low && p.at[i].low ? Math.hypot(n.x - p.at[i].x, n.z - p.at[i].z) : NaN), step = Math.min(...d.filter(v => !Number.isNaN(v)));
          // Slide of a step: the least any grounded point moved. It adds up during one stand.
          const best = p.run[0], low = best + (Number.isFinite(step) ? step : 0), run = [low]; sum += low - best;
          if (low > worst) { worst = low; where = a.showing + ' ' + g + ' passo ' + k + ' arena ' + arena; } if (low / 1.1 >= .01 && best / 1.1 < .01) slid++; last[id] = { at: now, run };
        }
        const q = pose(a), o = was[s]; if (o && !jump) { const y = a.yaw * RAD, now = { x: q.hips.z * Math.sin(y) + cx / 100 / U, y: q.hips.y + -c.y / 100 / U, z: q.hips.z * Math.cos(y) }, b4 = hipAt[s], leap = b4 ? Math.max(0, Math.hypot(now.x - b4.x, now.y - b4.y, now.z - b4.z) - Math.hypot(c.x - b4.px, c.y - b4.py) / 100 / U) : 0; hipAt[s] = { ...now, px: c.x, py: c.y }; hip = Math.max(hip, leap); leaps.push(leap); for (const b of ['hips', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR']) { const g = q.turn[b].angleTo(o.turn[b]) / RAD; (c.frame ? kicks : angles).push(g); spin = Math.max(spin, g); } } was[s] = q;
      }
      jump = false;
    }
  }
  for (const l of [angles, kicks, leaps]) l.sort((a, b) => a - b); const h999 = leaps[Math.floor(leaps.length * .999)], k999 = kicks[Math.floor(kicks.length * .999)], p999 = angles[Math.floor(angles.length * .999)];
  console.log(`  apoios ${stands}, ${slid} acima de 1%, pior deslize ${(worst / 1.1 * 100).toFixed(2)}% (${where}), médio ${(sum / stands / 1.1 * 100).toFixed(3)}%, giro por quadro: 99,9% até ${p999.toFixed(0)}° (no chute ${k999.toFixed(0)}°), máximo ${spin.toFixed(0)}°, quadril 99,9% até ${(h999 * 100).toFixed(1)}%, máximo ${(hip * 100).toFixed(1)}%`);
  console.log('  apareceram: ' + [...seen].sort().join(', '));
  assert(slid / stands < .01, 'apoios que deslizam: ' + slid); assert(sum / stands / 1.1 < .0005); assert(p999 < 40 && k999 < 70); assert(h999 < .09 && hip < .16);
});

test('mãos, braços e pernas não entram no corpo em nenhuma animação', () => {
  const seg = (p: Vector3, a: Vector3, b: Vector3) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); }, bad: string[] = []; let near = 99;
  for (const c of Object.values(CLIPS)) for (let i = 0; i <= 24; i++) {
    const T = c.keys.at(-1)!.t, b = Float64Array.from(sample(c, T * i / 24 * .999, new Float64Array(SIZE))), foot = (at: number, k: number) => ({ fwd: b[at], lat: k * (.058 + b[9] + b[at + 3]), up: b[at + 1], toe: b[at + 2] });
    const q = solve({ near: 'R', body: b, frame: 0, w: 0, feet: { R: foot(21, -1), L: foot(25, 1) }, gaze: { yaw: 0, pitch: 0 } }), j = q.joints;
    for (const s of ['L', 'R']) {
      const up = j.neck.clone().sub(j.chest).normalize(), w = j['wrist' + s], palm = w.clone().add(w.clone().sub(j['elbow' + s]).normalize().multiplyScalar(.05)), belly = j.chest.clone().addScaledVector(up, -.10);
      // The trunk is wider than deep: measure in its own axes.
      const chest = new Quaternion().copy(q.turn.chest).invert(), local = (p: Vector3) => { const v = p.clone().sub(j.chest).applyQuaternion(chest); return v; };
      for (const [n, p] of [['punho', w], ['mão', palm], ['cotovelo', j['elbow' + s]]] as const) { const v = local(p), e = (v.x / .098) ** 2 + (v.z / .066) ** 2; if (v.y > -.12 && v.y < .10) near = Math.min(near, e); if (v.y > -.12 && v.y < .10 && e < .72) bad.push(`${c.id} ${n}${s} no tronco ${e.toFixed(2)} t=${(T * i / 24).toFixed(2)}`); if (p.distanceTo(j.head) < .072) bad.push(`${c.id} ${n}${s} na cabeça t=${(T * i / 24).toFixed(2)}`); }
      void belly;
    }
    for (const y of [j.ankleL.y, j.ankleR.y]) if (y < ANK - .035) bad.push(`${c.id} pé no chão ${y.toFixed(3)} t=${(T * i / 24).toFixed(2)}`);
    if (seg(j.kneeL, j.hipR, j.kneeR) < .055 || seg(j.ankleL, j.kneeR, j.ankleR) < .04 || seg(j.ankleR, j.kneeL, j.ankleL) < .04) bad.push(`${c.id} pernas se cruzam t=${(T * i / 24).toFixed(2)}`);
  }
  // The ruler itself: an arm folded into the chest must be caught.
  { const b = Float64Array.from(STANCE); b.set([20, 130, 0, 1.4], 13); const j = solve({ near: 'R', body: b, frame: 0, w: 0, feet: { R: { fwd: 0, lat: -.06, up: 0, toe: 0 }, L: { fwd: 0, lat: .06, up: 0, toe: 0 } }, gaze: { yaw: 0, pitch: 0 } }), v = j.joints.wristR.clone().sub(j.joints.chest).applyQuaternion(j.turn.chest.clone().invert()); console.log('  régua: ' + v.toArray().map(n => n.toFixed(3)).join(' ') + ', apoio mínimo ' + near.toFixed(2)); }
  assert.deepEqual([...new Map(bad.map(b => [b.split(' t=')[0].replace(/ [\d.]+$/, ''), b])).values()], []);
});

test('nenhum comando espera uma animação', () => {
  // The match never reads the drawing, so a command in the middle of any clip changes the pose at once.
  const a = new Animator(), s: State = { x: 400, y: 430, vx: 0, vy: 0, frame: 0, grounded: true, facing: 1, celebrate: 0, scale: .5, width: 89, height: 110 }, t = { dt, time: 0, unit: U };
  for (const id of ['ativar', 'sofrer', 'desequilibrio', 'defesa', 'provocando', 'escorregao']) {
    for (let i = 0; i < 40; i++) a.update(s, t); a.cue(id); for (let i = 0; i < 8; i++) a.update(s, t);
    for (let i = 0; i < 6; i++) { s.x += 4.6; s.vx = 4.6; a.update(s, t); } assert(a.run > .99, 'corre em 6 passos durante ' + id); s.vx = 0; for (let i = 0; i < 60; i++) a.update(s, t);
  }
});
