// Finishes of the rare pieces: what the cloth, the metal or the hair is made of. Each one moves by itself and answers to the angle of the eye.
// p is the piece in model units (feet at 0, head near 1), so one pattern runs from the shirt to the shorts without a seam.
import { Color } from 'three/webgpu';
import { abs, cameraPosition, color, cos, dot, float, floor, fract, max, mix, mx_noise_float, normalWorld, normalize, positionGeometry, positionWorld, pow, saturate, sin, smoothstep, step, time, uniform, vec3 } from 'three/tsl';
import type { Finish } from '../data/acabamentos.ts';

export const motion = uniform(1); // 0 holds every finish still, for who asked for less movement
const T: any = time.mul(motion), hash = (p: any): any => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)), noise = (p: any): any => mx_noise_float(p);
const lin = (h: string): any => { const k = new Color(h); return vec3(k.r, k.g, k.b); };
// Points that light one after another inside a grid of cells.
const stars = (p: any, n: number, keep: number, rate: number): any => { const q: any = p.mul(n), id: any = floor(q), h: any = hash(id), off: any = vec3(hash(id.add(3)), hash(id.add(7)), hash(id.add(11))).sub(.5).mul(.5), d: any = fract(q).sub(.5).sub(off).length(); return smoothstep(.20, .02, d).mul(step(1 - keep, h)).mul(pow(sin(T.mul(rate).add(h.mul(90))).mul(.5).add(.5), 3)); };
const sweep = (p: any, every: number, wide: number): any => { const k: any = fract(p.y.mul(.55).add(p.x.mul(.5)).add(p.z.mul(.2)).sub(T.div(every))); return smoothstep(wide, 0, abs(k.sub(.5))); };

// Returns the new colour and the light it gives off. `lit` is 1 in the light and 0 in the shade.
export function finish(f: Finish, tone: any, lit: any): { tone: any; emit: any } {
  const p: any = positionGeometry, N: any = normalize(normalWorld), V: any = normalize(cameraPosition.sub(positionWorld)), face: any = saturate(dot(N, V)), a = lin(f.a), b = lin(f.b), c = lin(f.c ?? f.b), k = f.scale ?? 1, up: any = smoothstep(.1, 1, p.y), none: any = vec3(0);
  switch (f.kind) {
    case 'cetim': { // satin: soft folds that shine and a slow light crossing them
      const fold: any = sin(N.x.mul(6).add(p.y.mul(24)).add(noise(p.mul(9)).mul(3))).mul(.5).add(.5), s: any = pow(fold, 3).mul(face), g: any = mix(tone, mix(tone, b, .35), smoothstep(.75, .3, face)); return { tone: g.mul(s.mul(.42).add(.92)).add(sweep(p, 6, .05).mul(.10)), emit: none }; }
    case 'degrade': { // two or three colours sliding up the piece
      const w: any = sin(p.y.mul(7 * k).sub(T.mul(.9)).add(p.x.mul(1.5))).mul(.5).add(.5), g: any = mix(mix(a, b, smoothstep(0, .55, w)), c, smoothstep(.55, 1, w)); return { tone: g, emit: g.mul(sweep(p, 5, .06)).mul(.35) }; }
    case 'furta': { // two-tone silk: the colour changes with the angle
      const w: any = smoothstep(.25, .95, face.add(noise(p.mul(6).add(vec3(0, T.mul(.15), 0))).mul(.22))), g: any = mix(mix(c, b, smoothstep(.0, .5, w)), a, smoothstep(.45, 1, w)); return { tone: g.mul(1.05), emit: g.mul(pow(float(1).sub(face), 3)).mul(.5) }; }
    case 'folha': { // metal leaf: hard bands of reflection and a glint that crosses
      const r: any = N.y.mul(.6).add(N.x.mul(.35)).add(noise(p.mul(16)).mul(.10)).mul(.5).add(.5), g: any = mix(mix(a.mul(.42), a, smoothstep(.30, .42, r)), b, smoothstep(.62, .70, r)), s: any = stars(p, 46, .10, 3); return { tone: g.mul(mix(float(.82), float(1.06), lit)), emit: b.mul(sweep(p, 3.6, .035).mul(1.1).add(s.mul(1.4))) }; }
    case 'brilho': { // glitter
      const s: any = stars(p, 60 * k, .42, 3.4), s2: any = stars(p.add(.37), 34 * k, .2, 2.2); return { tone: mix(tone, tone.mul(1.12), s), emit: mix(b, vec3(1), .45).mul(s.mul(1.5)).add(c.mul(s2).mul(1.2)) }; }
    case 'lava': { // rock with fire running inside
      const q: any = vec3(p.x.mul(9), p.y.mul(8).sub(T.mul(.35)), p.z.mul(9)).mul(k), n: any = noise(q).add(noise(q.mul(2.3)).mul(.45)), v: any = smoothstep(.20, 0, abs(n)), core: any = smoothstep(.07, 0, abs(n)), breath: any = sin(T.mul(1.6).add(p.y.mul(6))).mul(.18).add(.82); return { tone: mix(a, a.mul(.45), smoothstep(-.3, .5, n)), emit: mix(b, c, core).mul(v).mul(breath).mul(1.7) }; }
    case 'chama': { // tongues of fire from the hem up
      const q: any = vec3(p.x.mul(11), p.y.mul(7).sub(T.mul(1.5)), p.z.mul(11)), n: any = noise(q).mul(.5).add(.5), h: any = saturate(float(1.05).sub(p.y.sub(f.from ?? .4).div(f.tall ?? .4))), w: any = smoothstep(.42, .75, h.mul(.8).add(n.mul(.45))), hot: any = smoothstep(.72, .98, h.mul(.8).add(n.mul(.45))); return { tone: mix(a, b, w), emit: mix(b, c, hot).mul(w).mul(float(.85).sub((dot as any)(mix(b, c, hot), vec3(.3, .5, .2)).mul(.62))) }; }
    case 'galaxia': { // deep space behind the cloth: it stays far when the athlete turns
      const q: any = p.add(V.mul(.10)), n: any = noise(q.mul(4.5).add(vec3(T.mul(.05), 0, T.mul(.03)))), m: any = noise(q.mul(9).add(7)), g: any = mix(mix(a, b, smoothstep(-.35, .45, n)), c, smoothstep(.12, .62, m.add(n.mul(.4)))); return { tone: g, emit: g.mul(.34).add(vec3(1).mul(stars(q, 38, .30, 1.8)).mul(1.7)).add(c.mul(stars(q.add(.5), 21, .22, 1.1)).mul(1.6)) }; }
    case 'aurora': { // curtains of light
      const x: any = p.x.mul(5).add(p.z.mul(4)), n: any = noise(vec3(x, p.y.mul(2.2), T.mul(.22))), v: any = sin(x.mul(4).add(n.mul(7)).add(T.mul(.7))).mul(.5).add(.5), g: any = mix(mix(a, b, smoothstep(.1, .7, v)), c, smoothstep(.55, 1, n.add(up.mul(.7)))); return { tone: g, emit: g.mul(pow(v, 2)).mul(.8) }; }
    case 'pulso': { // current running along the lines
      const w: any = pow(sin(p.y.mul(26 * k).sub(T.mul(4.2)).add(abs(p.x).mul(12))).mul(.5).add(.5), 6); return { tone: b, emit: mix(b, vec3(1), w.mul(.5)).mul(w.mul(1.9).add(.42)) }; }
    case 'neon': { // a tube with a small fault now and then
      const slow: any = floor(T.mul(9)), off: any = step(.93, hash(vec3(slow, 1, 2))).mul(.7), w: any = sin(p.y.mul(9).sub(T.mul(2.6))).mul(.5).add(.5), g: any = mix(b, c, w); return { tone: g, emit: g.mul(float(1.15).sub(off)) }; }
    case 'escama': { // scales: a wave of light walks over the skin of the snake
      const w: any = pow(sin(p.y.mul(13).add(p.x.mul(7)).sub(T.mul(2.1))).mul(.5).add(.5), 3), g: any = mix(mix(a, c, w.mul(.65)), b, w.mul(w)); return { tone: g, emit: b.mul(w).mul(.55) }; }
    case 'cristal': { // cut faces, each with its own light
      const q: any = floor(N.mul(3.2).add(p.mul(20))), h: any = hash(q), w: any = sin(h.mul(40).add(T.mul(1.3)).add(face.mul(9))).mul(.5).add(.5), g: any = mix(mix(a, b, h), c, w.mul(.6)); return { tone: g.mul(w.mul(.45).add(.75)), emit: mix(c, vec3(1), .5).mul(pow(w, 8)).mul(.95) }; }
    case 'agua': { // the net of light at the bottom of a pool
      const q: any = p.mul(8 * k), n1: any = noise(q.add(vec3(T.mul(.25), T.mul(.1), 0))), n2: any = noise(q.mul(1.4).sub(vec3(0, T.mul(.22), T.mul(.2)))), net: any = pow(float(1).sub(abs(n1.add(n2)).mul(1.5)).clamp(0, 1), 7), g: any = mix(a, b, up.mul(.7).add(n1.mul(.3))); return { tone: g, emit: c.mul(net).mul(.8) }; }
    case 'nevoa': { // smoke
      const n: any = noise(vec3(p.x.mul(5), p.y.mul(4).sub(T.mul(.22)), p.z.mul(5).add(T.mul(.1)))), m: any = noise(p.mul(11).add(vec3(T.mul(.12), T.mul(-.3), 0))), g: any = mix(mix(a, b, smoothstep(-.4, .5, n.add(m.mul(.4)))), c, smoothstep(.35, .8, n.add(m.mul(.5)))); return { tone: g, emit: g.mul(smoothstep(.2, .8, n)).mul(.35) }; }
    case 'prisma': { // hologram
      const w: any = face.mul(1.6).add(p.y.mul(1.4)).add(p.x.mul(.8)).add(T.mul(.12)), g: any = cos(vec3(w, w.add(.33), w.add(.67)).mul(6.2832)).mul(.36).add(.64), line: any = step(.5, fract(p.y.mul(60).add(p.x.mul(24)))).mul(.08); return { tone: mix(a, g, .78).add(line), emit: g.mul(pow(float(1).sub(face), 2)).mul(.55).add(sweep(p, 4, .05).mul(.5)) }; }
    case 'eclipse': { // obsidian with gold that flows, and the turquoise edge of the corona
      const q: any = vec3(p.x.mul(6), p.y.mul(5).sub(T.mul(.12)), p.z.mul(6)), n: any = noise(q).add(noise(q.mul(2.1).add(4)).mul(.4)), v: any = smoothstep(.055, 0, abs(n)), run: any = pow(sin(p.y.mul(12).sub(T.mul(1.8))).mul(.5).add(.5), 4), edge: any = pow(float(1).sub(face), 2.6); return { tone: mix(a, b, v.mul(.85)), emit: b.mul(v).mul(run.mul(1.6).add(.25)).add(c.mul(edge).mul(.75)) }; }
    case 'lunar': { // black sky and silver dust that turns with the light
      const edge: any = pow(float(1).sub(face), 2.4), band: any = pow(sin(p.y.mul(5).add(p.x.mul(6)).sub(T.mul(.8))).mul(.5).add(.5), 10); return { tone: mix(a, b.mul(.5), band.mul(.42)), emit: b.mul(stars(p, 52, .26, 1.5)).mul(1.5).add(c.mul(edge).mul(.8)).add(b.mul(band).mul(.12)) }; }
  }
  void max; void color; return { tone, emit: none };
}
