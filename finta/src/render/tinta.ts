// What things are made of: skin that lets light in, knit cloth, strands of hair, leather and metal. Real lamps light them.
import { Color, DoubleSide, MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3 } from 'three/webgpu';
import { atan, attribute, cameraPosition, color, dFdx, dFdy, dot, float, fract, length, max, min, mix, modelWorldMatrixInverse, normalLocal, normalMap, normalWorld, normalize, output, positionLocal, positionWorld, pow, saturate, sin, smoothstep, sqrt, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { finish } from './acabamento';
import type { Finishes } from '../data/acabamentos.ts';

export const INK = '#0c142e';
export const light = {
  key: uniform(new Vector3(-.42, .74, .62).normalize()),   // high, in front, from the left
  rim: uniform(new Vector3(.62, .40, -.68).normalize()),   // floodlights behind the pitch
  rimLeft: uniform(new Vector3(-.78, .30, -.55).normalize()),
  keyColor: uniform(new Color('#fff1dc')), power: uniform(3.0),
  rimColor: uniform(new Color('#bcd9ff')), rimColor2: uniform(new Color('#bcd9ff')), bounce: uniform(new Color('#3a4a6a')), // the floor gives a little of its colour back
  dim: uniform(1),                                          // 1 normal, lower during the eclipse
  line: uniform(.0042), studio: uniform(0),
};
export interface Paint {
  base?: string; map?: Texture; glow?: Texture; decal?: Texture; relief?: Texture; // relief: folds, seams and knit, 128 is flat
  fin?: Finishes; zones?: Texture;       // finish of a rare piece and where it goes: red the ground, green the drawing
  shade?: string; hot?: number;
  gloss?: 'cloth' | 'skin' | 'hair' | 'boot' | 'metal' | 'eye' | 'lash' | 'teeth' | 'lens';
  tip?: string; ink?: string; line?: number; sway?: ReturnType<typeof uniform>; emit?: number; twoSided?: boolean; bulk?: ReturnType<typeof uniform>;
  over?: number; // loose cloth that stays in front of what is under it: it comes this much towards the camera, so the outline does not change
  leg?: boolean;                         // the photograph of the legs is darker than the one of the arms
  roots?: string; dense?: number;        // hair that grows out of the scalp, and how much of it
  gaze?: ReturnType<typeof uniform>; second?: string; // where the eye looks, and the other colour of the iris
  knit?: number;                         // repeats of the weave across the piece
}
// ---- the few photographs everything shares
const files = new TextureLoader(), wait: Promise<unknown>[] = [];
const photo = (n: string, data = true) => { const t = new Texture(); t.flipY = false; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; t.colorSpace = data ? NoColorSpace : SRGBColorSpace; if (typeof document !== 'undefined') wait.push(files.loadAsync(`texturas/${n}.webp`).then(k => { t.image = k.image; t.needsUpdate = true; })); return t; };
export const SKIN = photo('pele', false), SKIN_REL = photo('pele_rel'), STRANDS = photo('fios'), KNIT = photo('malha'), LASH = photo('cilios');
export const textures = () => Promise.all(wait);

const front = (p: any, o: Paint): any => o.over ? p.add(normalize((modelWorldMatrixInverse as any).mul(vec4(cameraPosition, 1)).xyz.sub(p)).mul(MASK.g).mul(o.over)) : p;
const MASK: any = attribute('color', 'vec4'); // r occlusion, g tip, loose cloth or where hair grows
const packed = (x: any): any => vec3(x.mul(.5).add(.5), sqrt(saturate(float(1).sub(dot(x, x)))).mul(.5).add(.5));
const METAL = new Set(['folha']), SLEEK = new Set(['cetim', 'furta', 'cristal', 'agua', 'escama', 'eclipse', 'lunar', 'prisma', 'degrade']);

export function paint(o: Paint) {
  const gloss = o.gloss ?? 'cloth', shell = gloss === 'boot' || gloss === 'eye' || gloss === 'lens', soft = gloss === 'hair', m = shell || soft ? new MeshPhysicalNodeMaterial() : new MeshStandardNodeMaterial();
  const mask: any = o.leg ? vec4(mix(MASK.r, float(1), .5), MASK.g, MASK.b, MASK.a) : MASK;
  if (gloss === 'hair') { (m as any).specularIntensity = 0; } const base: any = uniform(new Color(o.base ?? '#ffffff')), N: any = normalize(normalWorld), Vw: any = normalize(cameraPosition.sub(positionWorld)), U: any = uv();
  let tone: any = o.map ? texture(o.map).rgb.mul(base) : base, shine: any = vec3(0), rough: any = float({ cloth: .80, skin: .5, hair: .46, boot: .34, metal: .28, eye: .16, lash: .8, teeth: .22, lens: .08 }[gloss]), metal: any = float(gloss === 'metal' ? 1 : 0), bump: any = null;
  const seen: any = mix(float(.62), float(1), mask.r), facing: any = saturate(dot(N, Vw)), ndk: any = dot(N, light.key);
  if (gloss === 'cloth') tone = min(tone, vec3(.72)); if (gloss === 'boot') tone = min(tone, vec3(.58)); // white cloth is not a lamp

  if (gloss === 'skin') {
    const t: any = texture(SKIN), r: any = texture(SKIN_REL); tone = base.mul(t.rgb).mul(o.leg ? vec3(2.44, 2.62, 2.62) : 2); rough = saturate(r.b.mul(.80).add(.20)); bump = r.rg.mul(2).sub(1).mul(.55);
    if (o.roots) { const grain: any = fract(sin(dot(positionLocal.mul(900).floor(), vec3(12.98, 78.2, 37.7))).mul(43758.5)); tone = mix(tone, color(o.roots).mul(.55), smoothstep(.25, .85, mask.g.add(grain.sub(.5).mul(.25))).mul(o.dense ?? .8)); rough = mix(rough, float(1), smoothstep(.2, .6, mask.g)); }
  }
  if (o.decal) { const d: any = texture(o.decal, gloss === 'skin' ? uv(1) : U); tone = mix(tone, d.rgb, d.a); }
  if (o.tip) tone = mix(tone, color(o.tip), smoothstep(.30, .92, mask.g));

  if (gloss === 'eye') {
    // A real eye: wet, with a soft limbus, fibres in the iris and a pupil. It moves inside the lids.
    const q: any = U.sub(.5).sub(vec2((o.gaze as any).x, (o.gaze as any).y).mul(.11)), r: any = length(q).mul(2), a: any = atan(q.y, q.x), fibre: any = sin(a.mul(46).add(sin(r.mul(38)).mul(.9))).mul(.5).add(.5), iris: any = mix(base, color(o.second ?? o.base ?? '#594536'), smoothstep(.20, .40, r)).mul(mix(float(.55), float(1.45), fibre.mul(smoothstep(.14, .34, r)))).mul(mix(float(1.35), float(.75), smoothstep(-.4, .4, q.y.mul(2))));
    const white: any = mix(vec3(.62, .56, .53), vec3(.42, .22, .19), smoothstep(.55, 1.05, r)); tone = mix(iris, white, smoothstep(.45, .51, r)); tone = mix(tone, tone.mul(.18), smoothstep(.36, .46, r).mul(smoothstep(.56, .47, r))); tone = mix(vec3(.004), tone, smoothstep(.155, .185, r)).mul(mix(float(.30), float(1), mask.r));
    if (o.emit) shine = shine.add(iris.mul(o.emit).mul(smoothstep(.47, .40, r)).mul(smoothstep(.16, .2, r)));
  }
  if (gloss === 'teeth') tone = mix(base, vec3(.30, .06, .06), smoothstep(.4, .6, mask.g));

  if (gloss === 'cloth') {
    const n = o.knit ?? 40, k: any = texture(KNIT, U.mul(vec2(n, n))), rel = o.relief; bump = k.rg.mul(2).sub(1).mul(.55);
    if (rel) { const e = 1.6 / ((rel.image as any)?.width ?? 1024), h: any = texture(rel, U).r, hx: any = texture(rel, U.add(vec2(e, 0))).r, hy: any = texture(rel, U.add(vec2(0, e))).r, f = 9 / 1024, wx: any = (texture(rel, U.add(vec2(f, 0))) as any).level(2).r.sub((texture(rel, U.sub(vec2(f, 0))) as any).level(2).r), wy: any = (texture(rel, U.add(vec2(0, f))) as any).level(2).r.sub((texture(rel, U.sub(vec2(0, f))) as any).level(2).r); bump = bump.add(vec2(h.sub(hx), h.sub(hy)).mul(2.6)).sub(vec2(wx, wy).mul(2.0)); tone = tone.mul(mix(float(1), h.mul(2), .42)); }
    shine = shine.add(tone.mul(pow(float(1).sub(facing).max(.0001), 3)).mul(.10).mul(light.dim).mul(seen)); // the fuzz of the knit catches light at the edge
  }
  if (gloss === 'boot' && o.relief) { const h: any = texture(o.relief).r; tone = tone.mul(mix(float(1), h.mul(2), .6)); const e = 1.5 / 512; bump = vec2(h.sub(texture(o.relief, U.add(vec2(e, 0))).r), h.sub(texture(o.relief, U.add(vec2(0, e))).r)).mul(3); }

  const lit: any = saturate(ndk.mul(.5).add(.5).mul(seen));
  if (o.fin) { const z: any = o.zones ? texture(o.zones).rgb : vec3(1, 0, 0); for (const [f, k] of [[o.fin.main, z.r], [o.fin.trim, z.g]] as const) if (f) { const r = finish(f, tone, smoothstep(.45, .6, lit)); tone = mix(tone, r.tone, k); shine = shine.add(r.emit.mul(k)); if (METAL.has(f.kind)) { metal = mix(metal, float(.9), k); rough = mix(rough, float(.30), k); } else if (SLEEK.has(f.kind)) rough = mix(rough, float(.36), k); } }

  if (gloss === 'hair') {
    // Cards of strands. The highlight runs across the direction in which the hair falls, once clear and once in its own colour.
    const s: any = texture(STRANDS), dp1: any = dFdx(positionWorld), dp2: any = dFdy(positionWorld), d1: any = dFdx(U), d2: any = dFdy(U), T: any = normalize(dp2.mul(d1.x).sub(dp1.mul(d2.x)).add(vec3(0, 1e-7, 0)));
    tone = tone.mul(s.r.mul(1.7)).mul(mix(float(.45), float(1), mask.r)); m.alphaTestNode = float(.27); m.alphaToCoverage = true; m.side = DoubleSide; m.opacityNode = s.a;
    const lobe = (L: any, power: number, shift: number): any => { const H: any = normalize(L.add(Vw)), th: any = dot(normalize(T.add(N.mul(shift))), H); return pow(sqrt(saturate(float(1).sub(th.mul(th)))), power); };
    const strand: any = s.r.mul(1.4), key: any = lobe(light.key, 110, .10).mul(.035).add(lobe(light.key, 30, -.12).mul(tone).mul(2.2)).mul(saturate(ndk.mul(.7).add(.45))), back: any = lobe(light.rim, 40, 0).mul(light.rimColor).mul(saturate(dot(N, light.rim).add(.3))).add(lobe(light.rimLeft, 40, 0).mul(light.rimColor2).mul(saturate(dot(N, light.rimLeft).add(.3))));
    shine = shine.add(key.mul(strand).mul(o.hot ?? .5).add(back.mul(tone.add(.004)).mul(.8)).mul(light.dim).mul(mask.r)); rough = float(1);
  }
  if (gloss === 'lash') { m.alphaTestNode = float(.3); m.alphaToCoverage = true; m.side = DoubleSide; m.opacityNode = texture(LASH).a; tone = vec3(.008); }
  if (gloss === 'skin') {
    // Light that goes under the skin comes out red where the shadow begins, and through thin parts against the lamps behind.
    const band: any = smoothstep(-.42, .02, ndk).mul(smoothstep(.42, .02, ndk)), thin: any = pow(saturate(dot(Vw.negate(), light.rim)), 4).add(pow(saturate(dot(Vw.negate(), light.rimLeft)), 4)).mul(pow(float(1).sub(facing).max(.0001), 2));
    shine = shine.add(tone.mul(vec3(1, .28, .16)).mul(band.mul(.16).add(thin.mul(.35))).mul(light.power.mul(.33)).mul(light.dim).mul(mask.r));
  }
  if (o.glow) shine = shine.add(texture(o.glow).rgb.mul(1.9));
  if (o.emit && gloss !== 'eye') shine = shine.add(tone.mul(o.emit).mul(1.3));

  m.colorNode = vec4(max(tone, 0).mul(seen), 1); m.roughnessNode = rough; m.metalnessNode = metal; m.aoNode = mask.r; m.emissiveNode = shine;
  m.outputNode = vec4(min(output.rgb, vec3(9)), output.a); // no pixel may burn the lens on its own
  if (bump) m.normalNode = normalMap(packed(bump));
  if (shell) { const p = m as MeshPhysicalNodeMaterial; p.clearcoat = gloss === 'boot' ? .30 : 1; p.clearcoatRoughness = gloss === 'boot' ? .22 : .04; }
  let p: any = positionLocal; if (o.bulk) p = p.add(normalize(normalLocal).mul(o.bulk as any)); if (o.sway) p = p.add((o.sway as any).mul(pow(mask.g, 1.6))); if (o.roots) p = p.sub(normalize(normalLocal).mul(smoothstep(.35, .9, mask.g).mul(.006))); if (o.bulk || o.sway || o.roots) m.positionNode = front(p, o);
  if (o.twoSided || gloss === 'cloth') m.side = DoubleSide;
  return Object.assign(m, { base });
}
void Vector2;
