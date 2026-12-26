// Ink and paint. Three values per material, a cold shadow, a rim from the floodlights and a contour of constant width.
import { BackSide, Color, DoubleSide, MeshBasicNodeMaterial, Texture, Vector3 } from 'three/webgpu';
import { attribute, cameraPosition, color, dot, float, fwidth, min, mix, modelWorldMatrixInverse, normalLocal, normalWorld, normalize, positionGeometry, positionLocal, positionWorld, pow, saturate, sin, smoothstep, texture, uniform, vec3, vec4 } from 'three/tsl';
import { finish } from './acabamento';
import type { Finishes } from '../data/acabamentos.ts';

export const INK = '#0c142e';
export const light = {
  key: uniform(new Vector3(-.30, .80, .62).normalize()),   // high, in front, a little from the left
  rim: uniform(new Vector3(.62, .40, -.68).normalize()),   // floodlights behind the pitch
  rimLeft: uniform(new Vector3(-.78, .30, -.55).normalize()),
  rimColor: uniform(new Color('#bcd9ff')), rimColor2: uniform(new Color('#bcd9ff')), bounce: uniform(new Color('#3a4a6a')), // the floor gives a little of its colour back
  dim: uniform(1),                                          // 1 normal, lower during the eclipse
  line: uniform(.0042),                                     // contour in model units
  studio: uniform(0),                                       // 1 in the menus: stronger edges, as in a photo studio
};
export interface Paint {
  base?: string; map?: Texture; glow?: Texture; decal?: Texture; relief?: Texture; // relief: folds, seams and knit, 128 is flat
  fin?: Finishes; zones?: Texture;       // finish of a rare piece and where it goes: red the ground, green the drawing
  shade?: string; hot?: number;          // shadow tint and strength of the third value
  gloss?: 'cloth' | 'skin' | 'hair' | 'boot' | 'metal';
  tip?: string; ink?: string; line?: number; sway?: ReturnType<typeof uniform>; emit?: number; twoSided?: boolean; bulk?: ReturnType<typeof uniform>;
  over?: number; // loose cloth that stays in front of what is under it: it comes this much towards the camera, so the outline does not change
}
const front = (p: any, o: Paint): any => o.over ? p.add(normalize((modelWorldMatrixInverse as any).mul(vec4(cameraPosition, 1)).xyz.sub(p)).mul(mask.g).mul(o.over)) : p;
const mask: any = attribute('color', 'vec4'); // r occlusion, g tip or loose cloth, b contour

export function paint(o: Paint) {
  const m = new MeshBasicNodeMaterial(), N: any = normalize(normalWorld), Vw: any = normalize(cameraPosition.sub(positionWorld));
  const base: any = uniform(new Color(o.base ?? '#ffffff'));
  let tone: any = o.map ? texture(o.map).rgb.mul(base) : base, shine: any = vec3(0);
  if ((o.gloss ?? 'cloth') === 'cloth') tone = min(tone, vec3(.86)); // white cloth is not a lamp
  if (o.decal) { const d: any = texture(o.decal); tone = mix(tone, d.rgb, d.a); }
  if (o.tip) tone = mix(tone, color(o.tip), smoothstep(.30, .92, mask.g));
  const gloss = o.gloss ?? 'cloth';

  // Occlusion moves the edge of the shadow, so armpits, neck and hem stay dark in any pose.
  const lit: any = dot(N, light.key).mul(.5).add(.5).mul(mix(float(.52), float(1), mask.r)), aa: any = fwidth(lit).mul(.75).add(gloss === 'skin' ? .012 : .007);
  const cut = gloss === 'skin' ? .53 : gloss === 'hair' ? .55 : .545;
  const day: any = smoothstep(float(cut).sub(aa), float(cut).add(aa), lit);
  if (o.fin) { const z: any = o.zones ? texture(o.zones).rgb : vec3(1, 0, 0); for (const [f, k] of [[o.fin.main, z.r], [o.fin.trim, z.g]] as const) if (f) { const r = finish(f, tone, day); tone = mix(tone, r.tone, k); shine = shine.add(r.emit.mul(k)); } }
  if (o.relief) tone = tone.mul(texture(o.relief).r.mul(2));

  // The shadow keeps the colour alive: deeper and richer, never grey, with a breath of the floor from below.
  const rich: any = pow(tone.max(.0001), vec3(1.28)), cold: any = o.shade ? tone.mul(color(o.shade)) : gloss === 'skin' ? mix(rich, tone, .45).mul(vec3(.74, .56, .62)) : rich.mul(vec3(.62, .60, .84));
  const under: any = saturate(N.y.negate().mul(.6).add(.4)), dark: any = cold.add(light.bounce.mul(under).mul(.045)).add(tone.mul(.03));
  const form: any = smoothstep(cut, .96, lit), high: any = smoothstep(.0, .9, positionGeometry.y);
  let out: any = mix(dark, tone.mul(mix(float(.90), float(1.09), form)), day);
  if (gloss === 'skin') out = mix(out, tone.mul(vec3(.98, .66, .60)), smoothstep(cut - .06, cut, lit).mul(float(1).sub(day)).mul(.7)); // light under the skin at the edge of the shadow
  const deep: any = smoothstep(.29, .25, lit); out = mix(out, out.mul(vec3(.70, .68, .84)), deep.mul(.65));
  out = out.mul(mix(float(.90), float(1.03), high));

  const H: any = normalize(light.key.add(Vw)), spec: any = saturate(dot(N, H));
  if (gloss === 'hair') {
    // A broken band across the locks, and a thinner one under it.
    const y: any = N.y.add(sin(positionGeometry.x.mul(210).add(positionGeometry.z.mul(170))).mul(.035)), band: any = smoothstep(.44, .49, y).mul(smoothstep(.78, .71, y)).mul(day), thin: any = smoothstep(.24, .27, y).mul(smoothstep(.34, .31, y)).mul(day);
    out = mix(out, tone.mul(1.5).add(.09), band.mul(o.hot ?? .55)); out = mix(out, tone.mul(1.3).add(.04), thin.mul((o.hot ?? .55) * .6));
  } else {
    const k = { cloth: .955, skin: .972, boot: .93, metal: .90 }[gloss], s: any = smoothstep(k - .010, k + .010, spec).mul(day);
    out = mix(out, mix(out, vec3(1), gloss === 'boot' || gloss === 'metal' ? .75 : .30), s.mul(o.hot ?? (gloss === 'cloth' ? 0 : gloss === 'skin' ? .38 : .8)));
    if (gloss === 'boot' || gloss === 'metal') out = out.add(tone.mul(pow(spec, 14)).mul(.28));
  }
  // Two lamps from behind, one on each side: they cut the athlete out of any place.
  const edge: any = float(1).sub(saturate(dot(N, Vw))), occ: any = mix(float(.4), float(1), mask.r), wide: any = light.studio.mul(.05), side = (d: any, k: number): any => smoothstep(float(.45).sub(wide), float(.51).sub(wide), edge.mul(smoothstep(.05, .75, dot(N, d))).mul(k)).mul(occ);
  const r1: any = side(light.rim, 1.25), r2: any = side(light.rimLeft, 1.05), force = gloss === 'skin' ? .58 : .72, hard: any = light.studio.mul(.55).add(1);
  out = mix(out, out.mul(.45).add(light.rimColor.mul(.62).mul(hard)), r1.mul(force)); out = mix(out, out.mul(.5).add(light.rimColor2.mul(.55).mul(hard)), r2.mul(force * .9));
  out = out.add(shine).mul(light.dim);
  if (o.glow) out = out.add(texture(o.glow).rgb.mul(1.9));
  if (o.emit) out = out.add(tone.mul(o.emit));
  m.colorNode = vec4(out, 1);
  let p: any = positionLocal; if (o.bulk) p = p.add(normalize(normalLocal).mul(o.bulk as any)); if (o.sway) p = p.add((o.sway as any).mul(pow(mask.g, 1.6))); if (o.bulk || o.sway) m.positionNode = front(p, o);
  if (o.twoSided) m.side = DoubleSide;
  return Object.assign(m, { base });
}
export function contour(o: Paint) {
  const m = new MeshBasicNodeMaterial({ side: BackSide });
  m.colorNode = vec4(color(o.ink ?? INK).mul(light.dim), 1);
  let p: any = positionLocal.add(normalize(normalLocal).mul(light.line.mul(o.line ?? 1)).mul(mask.b));
  if (o.bulk) p = p.add(normalize(normalLocal).mul(o.bulk as any));
  if (o.sway) p = p.add((o.sway as any).mul(pow(mask.g, 1.6)));
  m.positionNode = front(p, o);
  return m;
}
// The line takes the colour of what it surrounds, dark and rich. Dark cloth would vanish on a night pitch: its line turns steel blue.
export function inkFor(hex: string) {
  const v = parseInt(hex.slice(1), 16), c = [v >> 16, v >> 8 & 255, v & 255]; if (.3 * c[0] + .59 * c[1] + .11 * c[2] < 46) return '#4a6890';
  const ink = [12, 20, 46], own = c.map(x => 255 * Math.pow(x / 255, 1.7) * .30); return '#' + ink.map((x, i) => Math.round(x * .45 + own[i] * .55).toString(16).padStart(2, '0')).join('');
}
