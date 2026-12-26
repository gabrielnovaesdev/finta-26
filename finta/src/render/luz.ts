// The lamps of the scene and the film they are shot on. One key in front, two floodlights behind, and the glow of the place all around.
import { BackSide, BoxGeometry, Color, DirectionalLight, Group, Mesh, MeshBasicNodeMaterial, PMREMGenerator, Scene, SphereGeometry, Vector3, type RenderTarget, type WebGPURenderer } from 'three/webgpu';
import { color, dot, float, max, mix, positionLocal, saturate, smoothstep, sqrt, vec3 } from 'three/tsl';
import { light } from './tinta';

export interface Mood3 { key: string; power: number; dir: [number, number, number]; rim: string; rim2: string; back: number; sky: string; glow: string; floor: string; fill: number } // the light of one place
export const NIGHT: Mood3 = { key: '#fff1dc', power: 3.1, dir: [-.42, .74, .62], rim: '#bcd9ff', rim2: '#ffd9ac', back: 2.6, sky: '#0a1226', glow: '#31456e', floor: '#2a3324', fill: .62 };

// ---- film: the curve that turns light into a picture. unfilm is its inverse, for pictures that already went through it.
export const film = (c: any): any => { const x: any = max(c, 0); return saturate(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14))); };
export const unfilm = (c: any): any => { const top: any = max(max(c.r, c.g), c.b), y: any = saturate(mix(c, vec3(top), smoothstep(.82, .99, top))).mul(.94), b: any = y.mul(.59).sub(.03), a: any = float(2.51).sub(y.mul(2.43)); return b.add(sqrt(max(b.mul(b).add(a.mul(y).mul(.56)), 0))).div(a.mul(2)); };
void dot;

export class Lamps {
  lift = 1; // the match asks for a little more light on who plays
  readonly group = new Group(); readonly key = new DirectionalLight('#ffffff', 3); private rim = new DirectionalLight('#ffffff', 3); private rim2 = new DirectionalLight('#ffffff', 3); private made: RenderTarget | null = null; private lit = ''; private gen: PMREMGenerator | null = null; private look = NIGHT; private at = new Vector3(); private up = new Vector3(0, 1, 0);
  constructor(shadow: number) {
    this.group.add(this.key, this.key.target, this.rim, this.rim.target, this.rim2, this.rim2.target); const s = this.key.shadow; s.radius = 2.6; s.bias = -.0009; s.normalBias = .012; Object.assign(s.camera, { near: 2, far: 26 }); this.quality(shadow); this.span(6.6);
  }
  quality(shadow: number) { this.key.castShadow = shadow > 0; if (shadow) { this.key.shadow.mapSize.set(shadow, shadow); this.key.shadow.map?.dispose(); (this.key.shadow as any).map = null; } }
  // The shadow covers what the camera sees and nothing else, so it stays sharp.
  private wide = 0; span(w: number, x = 0, y = 1.6) { if (Math.abs(w - this.wide) > .02) { this.wide = w; Object.assign(this.key.shadow.camera, { left: -w, right: w, top: Math.min(w, 4.6), bottom: -Math.min(w, 3.6) }); this.key.shadow.camera.updateProjectionMatrix(); } this.at.set(x, y, 0); }
  mood(renderer: WebGPURenderer, scenes: Scene[], m: Mood3) {
const id = [m.sky, m.glow, m.floor, m.key, m.rim, m.rim2].join(); if (this.look !== m || !this.made) { this.look = m; this.from[0].set(...m.dir).normalize(); (light.keyColor.value as Color).set(m.key); light.power.value = m.power; (light.rimColor.value as Color).set(m.rim); (light.rimColor2.value as Color).set(m.rim2); (light.bounce.value as Color).set(m.floor); }
    // One reflection map for the whole game, painted again when the place changes: the materials never notice.
    if (this.lit === id) return; this.lit = id; this.bake(renderer, m); for (const s of scenes) { s.environment = this.made!.texture; s.environmentIntensity = m.fill; }
  }
  // The menus: the light of the tunnel takes the colour of the screen.
  wash(c: Color) { (light.rimColor.value as Color).set(this.look.rim).lerp(c, .55); (light.rimColor2.value as Color).set(this.look.rim2).lerp(c, .35); }
  // Every shot is lit again for its own side: the lamps walk with the camera, so faces and edges keep the light they were made for.
  yaw = 0; private from = [light.key, light.rim, light.rimLeft].map(u => (u.value as Vector3).clone());
  update(scenes: Scene[]) {
    [light.key, light.rim, light.rimLeft].forEach((u, i) => (u.value as Vector3).copy(this.from[i]).applyAxisAngle(this.up, this.yaw)); for (const s of scenes) s.environmentRotation.y = this.yaw;
    const d = light.dim.value as number, put = (l: DirectionalLight, v: Vector3, c: Color, p: number) => { l.position.copy(v).multiplyScalar(13).add(this.at); l.target.position.copy(this.at); l.target.updateMatrixWorld(); l.color.copy(c); l.intensity = p; };
    put(this.key, light.key.value as Vector3, light.keyColor.value as Color, (light.power.value as number) * d * this.lift); put(this.rim, light.rim.value as Vector3, light.rimColor.value as Color, this.look.back * 1.3 * this.lift); put(this.rim2, light.rimLeft.value as Vector3, light.rimColor2.value as Color, this.look.back * 1.05 * this.lift); for (const s of scenes) s.environmentIntensity = this.look.fill * (.35 + .65 * d);
  }
  // What shines on wet eyes, leather and metal: a dark sky, four banks of lamps and the ground.
  private bake(renderer: WebGPURenderer, m: Mood3) {
    const s = new Scene(), h: any = positionLocal.normalize().y, dome = new MeshBasicNodeMaterial({ side: BackSide }); dome.colorNode = mix(mix(color(m.floor).mul(.9), color(m.glow), smoothstep(-.12, .03, h)), color(m.sky), smoothstep(.02, .55, h)); s.add(new Mesh(new SphereGeometry(20, 32, 20), dome));
    for (const [x, y, z, w, tall, c, k] of [[-9, 8, 9, 5, 2.4, m.key, 9], [9, 7, 8, 4, 2, m.key, 4], [11, 7, -9, 6, 2, m.rim, 10], [-11, 6, -9, 6, 2, m.rim2, 9], [0, 12, 1, 5, 1.6, m.key, 4]] as const) { const q = new MeshBasicNodeMaterial(); q.colorNode = (color(c) as any).mul(k); const b = new Mesh(new BoxGeometry(w, tall, .2), q); b.position.set(x, y, z); b.lookAt(0, 0, 0); s.add(b); }
    this.gen ??= new PMREMGenerator(renderer); const old = renderer.getRenderTarget(); this.made = (this.gen as any).fromScene(s, .03, .1, 100, { renderTarget: this.made }) as RenderTarget; renderer.setRenderTarget(old); s.traverse(o => { const q = o as Mesh; if (q.isMesh) { q.geometry.dispose(); (q.material as any).dispose(); } });
  }
}
void vec3;
