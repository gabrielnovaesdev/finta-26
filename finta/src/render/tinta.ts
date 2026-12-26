// Ink and paint. Three values per material, a cold shadow, a rim from the floodlights and a contour of constant width.
import { BackSide, Color, DoubleSide, MeshBasicNodeMaterial, Texture, Vector3 } from 'three/webgpu';
import { attribute, cameraPosition, color, dot, float, fwidth, max, mix, normalLocal, normalWorld, normalize, positionLocal, positionWorld, pow, saturate, smoothstep, texture, uniform, vec3, vec4 } from 'three/tsl';

export const INK = '#0c142e';
export const light = {
  key: uniform(new Vector3(-.30, .80, .62).normalize()),   // high, in front, a little from the left
  rim: uniform(new Vector3(.55, .42, -.72).normalize()),   // floodlights behind the pitch
  rimLeft: uniform(new Vector3(-.75, .35, -.55).normalize()),
  rimColor: uniform(new Color('#bcd9ff')),
  dim: uniform(1),                                          // 1 normal, lower during the eclipse
  line: uniform(.0042),                                     // contour in model units
};
export interface Paint {
  base?: string; map?: Texture; glow?: Texture; decal?: Texture;
  shade?: string; hot?: number;          // shadow tint and strength of the third value
  gloss?: 'cloth' | 'skin' | 'hair' | 'boot' | 'metal';
  tip?: string; ink?: string; line?: number; sway?: ReturnType<typeof uniform>; emit?: number; twoSided?: boolean; bulk?: ReturnType<typeof uniform>;
}
const mask: any = attribute('color', 'vec4'); // r occlusion, g tip or loose cloth, b contour

export function paint(o: Paint) {
  const m = new MeshBasicNodeMaterial(), N: any = normalize(normalWorld), Vw: any = normalize(cameraPosition.sub(positionWorld));
  const base: any = uniform(new Color(o.base ?? '#ffffff'));
  let tone: any = o.map ? texture(o.map).rgb.mul(base) : base;
  if (o.decal) { const d: any = texture(o.decal); tone = mix(tone, d.rgb, d.a); }
  if (o.tip) tone = mix(tone, color(o.tip), smoothstep(.30, .92, mask.g));
  const gloss = o.gloss ?? 'cloth';

  // Occlusion moves the edge of the shadow, so armpits, neck and hem stay dark in any pose.
  const lit: any = dot(N, light.key).mul(.5).add(.5).mul(mix(float(.52), float(1), mask.r)), aa: any = fwidth(lit).mul(.75).add(.006);
  const cut = gloss === 'skin' ? .50 : gloss === 'hair' ? .54 : .52;
  const day: any = smoothstep(float(cut).sub(aa), float(cut).add(aa), lit);
  const cold: any = o.shade ? color(o.shade) : gloss === 'skin' ? vec3(.70, .50, .56) : vec3(.55, .56, .78);
  let out: any = mix(tone.mul(cold), tone, day);
  const deep: any = smoothstep(.30, .27, lit); out = mix(out, out.mul(vec3(.72, .72, .86)), deep.mul(.7));

  const H: any = normalize(light.key.add(Vw)), spec: any = saturate(dot(N, H));
  if (gloss === 'hair') {
    // A broken band across the locks.
    const y: any = normalWorld.y, band: any = smoothstep(.46, .50, y).mul(smoothstep(.80, .74, y)).mul(day);
    out = mix(out, tone.mul(1.55).add(.10), band.mul(o.hot ?? .55));
  } else {
    const k = { cloth: .955, skin: .978, boot: .93, metal: .90 }[gloss], s: any = smoothstep(k - .008, k + .008, spec).mul(day);
    out = mix(out, mix(out, vec3(1), gloss === 'boot' || gloss === 'metal' ? .75 : .30), s.mul(o.hot ?? (gloss === 'cloth' ? 0 : gloss === 'skin' ? .42 : .8)));
  }
  const edge: any = float(1).sub(saturate(dot(N, Vw))), side: any = max(dot(N, light.rim), dot(N, light.rimLeft).mul(.8));
  const rim: any = smoothstep(.44, .50, edge.mul(smoothstep(.05, .75, side)).mul(1.25)).mul(mix(float(.4), float(1), mask.r));
  out = mix(out, out.mul(.45).add(light.rimColor.mul(.62)), rim.mul(gloss === 'skin' ? .62 : .72));
  out = out.mul(light.dim);
  if (o.glow) out = out.add(texture(o.glow).rgb.mul(1.9));
  if (o.emit) out = out.add(tone.mul(o.emit));
  m.colorNode = vec4(out, 1);
  let p: any = positionLocal; if (o.bulk) p = p.add(normalize(normalLocal).mul(o.bulk as any)); if (o.sway) p = p.add((o.sway as any).mul(pow(mask.g, 1.6))); if (o.bulk || o.sway) m.positionNode = p;
  if (o.twoSided) m.side = DoubleSide;
  return Object.assign(m, { base });
}
export function contour(o: Paint) {
  const m = new MeshBasicNodeMaterial({ side: BackSide });
  m.colorNode = vec4(color(o.ink ?? INK).mul(light.dim), 1);
  let p: any = positionLocal.add(normalize(normalLocal).mul(light.line.mul(o.line ?? 1)).mul(mask.b));
  if (o.bulk) p = p.add(normalize(normalLocal).mul(o.bulk as any));
  if (o.sway) p = p.add((o.sway as any).mul(pow(mask.g, 1.6)));
  m.positionNode = p;
  return m;
}
// Dark cloth vanishes on a night pitch: its contour turns steel blue, as the art bible asks.
export function inkFor(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return .3 * (v >> 16) + .59 * (v >> 8 & 255) + .11 * (v & 255) < 46 ? '#4a6890' : INK;
}
