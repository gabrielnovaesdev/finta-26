// Shapes of the wardrobe. Each pack loads once; an athlete borrows a shape and binds it to its own bones.
import { BufferAttribute, Matrix4, Skeleton, SkinnedMesh, Vector3, type Bone, type BufferGeometry } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Look } from '../data/kit.ts';
import { BEARDS, GLASSES, HAIRS, HATS, backOf, gearOf, shirtOf, type HatSpec } from '../data/wardrobe.ts';
import { clamp, smooth } from './clips';

interface Shape { geometry: BufferGeometry; bones: string[]; inverses: Matrix4[]; bind: Matrix4 }
const shapes: Record<string, Shape> = {}, packs: Record<string, Promise<void>> = {};
const PACK = (n: string) => /^cabelo_/.test(n) ? 'cabelos' : /^(chapeu|oculos|lente|barba)_/.test(n) ? 'cabeca' : /^costas_/.test(n) ? 'costas' : 'roupas';
export const load = (pack: string) => packs[pack] ??= new GLTFLoader().loadAsync(`assets/${pack}.glb`).then(g => { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { const m = o as SkinnedMesh; if (m.isSkinnedMesh) shapes[m.name] = { geometry: m.geometry, bones: m.skeleton.bones.map(b => b.name), inverses: m.skeleton.boneInverses, bind: m.bindMatrix.clone() }; }); }).catch(e => { delete packs[pack]; throw e; });

export interface Wear { hair: string; hat?: HatSpec; glass: string; beard: string; cut: string; gear: string; both: boolean; back: string }
export function wear(look: Look): Wear {
  const cut = shirtOf(look).cut, gear = gearOf(Number(look.gear ?? 0)), hair = HAIRS[look.hair] ?? '', beard = BEARDS[Number(look.beard ?? 0)] ?? '';
  return { hair: hair && 'cabelo_' + hair, hat: look.hat ? HATS[look.hat] : undefined, glass: GLASSES[look.eyes]?.model ?? '', beard: beard && beard !== 'sombra' ? 'barba_' + beard : '', cut: cut === 'v' ? '' : cut, gear: gear?.model ?? '', both: !!gear?.both, back: backOf(Number(look.back ?? 0))?.model ?? '' };
}
// Shapes outside the base model that this look asks for.
export function names(w: Wear, has: (n: string) => boolean) {
  const out = [w.hair, w.hat?.model, w.beard]; if (w.glass) out.push('oculos_' + w.glass, 'lente_' + w.glass); if (w.cut) out.push('camisa_' + w.cut, 'gola_' + w.cut); if (w.cut === 'regata') out.push('ombros'); if (w.back) out.push('costas_' + w.back); if (w.gear) out.push(w.gear + 'L', w.gear + 'R');
  return out.filter((n): n is string => !!n && !has(n));
}
export const missing = (list: string[]) => [...new Set(list.filter(n => !shapes[n]).map(PACK))];
export const shape = (n: string) => shapes[n];

// Hair under a hat is pressed to the scalp where the hat touches it.
const C = new Vector3(0, .917, -.014), R = new Vector3(.0735, .0835, .0885), pressed = new Map<string, BufferGeometry>();
export function press(name: string, g: BufferGeometry, h?: HatSpec): BufferGeometry {
  if (!h || h.hair === 'livre') return g; const key = [name, h.hair, h.y, h.tilt].join(); const old = pressed.get(key); if (old) return old;
  const out = g.clone(), p = g.attributes.position.clone() as BufferAttribute, c = g.attributes.color.clone() as BufferAttribute, max = h.hair === 'topo' ? 1.10 : 1.085;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), line = y - h.y + z * h.tilt, k = h.hair === 'faixa' ? smooth(.024, .011, Math.abs(line)) : smooth(-.014, .004, line); if (k <= 0) continue;
    const a = (x - C.x) / R.x, b = (y - C.y) / R.y, d = (z - C.z) / R.z, n = Math.hypot(a, b, d), to = n + (Math.min(n, max) - n) * k, f = to / n; p.setXYZ(i, C.x + a * f * R.x, C.y + b * f * R.y, C.z + d * f * R.z); c.setY(i, c.getY(i) * clamp(1 - k));
  }
  out.setAttribute('position', p); out.setAttribute('color', c); pressed.set(key, out); return out;
}
export function bind(name: string, bones: Record<string, Bone>, geometry = shapes[name].geometry) {
  const s = shapes[name], m = new SkinnedMesh(geometry); m.name = name; m.bind(new Skeleton(s.bones.map(b => bones[b]), s.inverses), s.bind); m.frustumCulled = false; return m;
}
