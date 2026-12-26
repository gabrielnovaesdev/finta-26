// The eleven places. Each one is a set shot in Blender (assets-src/real/arenas.py) plus what lives in it: people, floor, wind, light.
// Every place is at dusk or at night, so the white ball always wins against what is behind it.
import { BoxGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, PlaneGeometry, TorusGeometry, type Object3D } from 'three/webgpu';
import { abs, color, float, fract, fwidth, max, min, mix, positionLocal, sin, smoothstep, step, time, uv, vec3, vec4 } from 'three/tsl';
import { noise } from './ruido';
import { flat, rnd, type Arena } from './arena';
import { light } from './tinta';
import { NIGHT, type Mood3 } from './luz';

const lamp = (c: string, gain = 1.6) => { const m = flat(vec4((color(c) as any).mul(gain).mul(light.dim), 1)); m.userData.lamp = true; return m; };
const at = <T extends Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const mood = (m: Partial<Mood3>): Mood3 => ({ ...NIGHT, ...m });
// Cloth that hangs or flies: it follows the wind and any ball that touches it.
const cloth = (a: Arena, x: number, y: number, z: number, w: number, h: number, c: string, gain = .72) => {
  const p: any = positionLocal, k: any = float(h / 2).sub(p.y).div(h), wave: any = sin(time.mul(1.7).add(p.x.mul(2)).add(x * 3)).mul(k).mul(.035), fold: any = sin(p.x.mul(38 / w).add(x * 9)).mul(k).mul(.012);
  const m = flat(vec4((color(c) as any).mul(sin(p.x.mul(38 / w).add(x * 9).add(1.2)).mul(.16).add(wave.mul(2.4)).add(.86)).mul(smoothstep(.5, .46, abs(uv().x.sub(.5))).mul(.12).add(.88)).mul(gain).mul(light.dim), 1), { side: DoubleSide });
  m.positionNode = p.add(vec3((a.gale as any).mul(k).mul(.25).add(sin(time.mul(14)).mul(a.knock).mul(k).mul(.16)), 0, wave.add(fold).add((a.knock as any).mul(k).mul(.22)))); a.add(at(new Mesh(new PlaneGeometry(w, h, 14, 8), m), x, y - h / 2, z));
};
const wires = (a: Arena, z: number, x0: number, x1: number, y0: number, y1: number, cell: number, alpha: number, tone = '#8fa2c0') => { const u: any = positionLocal.x.add(positionLocal.y).div(cell), v: any = positionLocal.x.sub(positionLocal.y).div(cell), g = (q: any): any => smoothstep(fwidth(q).mul(1.2).add(.045), .02, abs(fract(q).sub(.5))), m = flat(vec4((color(tone) as any).mul(light.dim), max(g(u), g(v)).mul(alpha)), { transparent: true, depthWrite: false, side: DoubleSide }), mesh = at(new Mesh(new PlaneGeometry(x1 - x0, y1 - y0), m), (x0 + x1) / 2, (y0 + y1) / 2, z); mesh.renderOrder = -2; a.add(mesh); };
// A living flame, for the bowls of the temple and of the crown.
const flame = (a: Arena, x: number, y: number, z: number, hot: string, cold: string, s = 1) => { const f: any = uv(), n: any = noise(vec3(f.x.mul(4), f.y.mul(2.6).sub(time.mul(2.4)), x)), body: any = smoothstep(.46, .10, abs(f.x.sub(.5).add(n.mul(.16).mul(f.y))).add(f.y.mul(.44)).add(n.mul(.10))), m = flat(vec4((mix(color('#fff4e0'), mix(color(hot), color(cold), f.y), smoothstep(.95, .55, body)) as any).mul(2.6).mul(light.dim), body), { transparent: true, depthWrite: false }); m.userData.lamp = true; const o = at(new Mesh(new PlaneGeometry(.9 * s, 1.2 * s), m), x, y, z); o.renderOrder = 1; a.add(o); };

export const SCENES: Record<string, (a: Arena) => void> = {
  // ---- 1. A clay pitch between the houses, at the end of the afternoon.
  terrao(a) {
    a.rim = '#ffcfa0'; a.dust = '#c08a5e'; a.deckTone = ['#ffd9a0', '#3a2a22', '#6b4a38']; a.calmGale = .06; a.mood = mood({ key: '#ffd3a0', power: 3.3, rim: '#ff9a5c', rim2: '#ffc890', back: 3.0, sky: '#2a1c38', glow: '#a4583c', floor: '#5a3422', fill: .58 });
    a.picture('terrao'); a.folk([[-11, 11, .42, -7.0, 3.0], [-11, 11, .74, -7.8, 2.4]], ['#a83c34', '#c08a4c', '#4c4a8a', '#d8cbb0', '#3f6a6e', '#8a7a5a'], { phones: .3, light: .9 });
    a.boards([['TERRÃO DA VILA', '#ffcf7a'], ['FOMINHA', '#f3e3c3'], ['QUEM PERDE LAVA O COLETE', '#e08a5a']], { back: '#5a2c22', painted: true, top: '#6a4030' });
    a.pitch({ tex: 'terra', size: 3.4, tint: '#d8875c', gain: .74, bump: 1.1, line: '#efe0c4', mark: .62, far: '#1c0f0e' }); a.bits('poeira', ['#d7a56a', '#b5835a']);
  },
  // ---- 2. The stadium in the middle of the city.
  luzes(a) {
    a.rim = '#bcd9ff'; a.deckTone = ['#cfe6ff', '#1c2434', '#3c475e']; a.mood = NIGHT;
    a.picture('luzes', -21); a.bowl({ tones: ['#4a5c94', '#8a2f3c', '#d8d4cc', '#33498f', '#4c4e77', '#a88a4a', '#3c5a72'], stand: ['#39415a', '#161b2a'] }); a.boards([['FOMINHA', '#f0c050'], ['LUZES DA CIDADE', '#7fd8cc'], ['ESCADA DO ECLIPSE', '#a8bcf0'], ['1 CONTRA 1', '#7fd8cc']]);
    a.pitch({ tex: 'grama', size: 2.6, tint: '#5f9a4c', gain: .62, bump: 1.2, line: '#eef4ee', mark: .72, style: 'corte', far: '#060c0a' });
  },
  // ---- 3. Between the containers of a red harbour.
  porto(a) {
    a.rim = '#ffb48a'; a.dust = '#a8958f'; a.deckTone = ['#ffa040', '#2a2426', '#6e4438']; a.mood = mood({ key: '#ffcf9c', power: 3.2, rim: '#ff7a48', rim2: '#ffb070', back: 3.2, sky: '#28142c', glow: '#93402e', floor: '#4a3630', fill: .52 });
    a.picture('porto'); a.folk([[-9, 9, .42, -7.0, 3.0], [-9, 9, .74, -7.8, 2.3]], ['#d87a34', '#8a4a3c', '#3c5a7e', '#c8b89a', '#8a5a2c'], { phones: .5, light: .9 }); a.boards([['PORTO RUBRO', '#ffb14d'], ['FOMINHA', '#f3d9c0'], ['CAIS 7', '#ff7a5a']], { back: '#2a1216', top: '#7a4a38' });
    a.pitch({ tex: 'concreto', size: 4.2, tint: '#c8b0a4', gain: .52, bump: 1, line: '#f0dcc0', mark: .55, wet: 1, far: '#100809' }); a.bits('poeira', ['#d8a080', '#a87a6a'], 50);
  },
  // ---- 4. The beach right after the sun is gone.
  costa(a) {
    a.rim = '#ffc4a8'; a.dust = '#d8bd98'; a.deckTone = ['#ffe8c8', '#23424c', '#4a7680']; a.calmGale = .12; a.mood = mood({ key: '#ffdcb8', power: 3.2, rim: '#ff8f70', rim2: '#c890d8', back: 3.0, sky: '#2c2850', glow: '#a85a58', floor: '#6a5444', fill: .60 });
    a.picture('costa'); a.folk([[-8.4, 8.8, .42, -7.0, 3.5], [-8.4, 8.8, .74, -7.8, 2.8]], ['#d8604c', '#3f9aa0', '#e0b058', '#7c5a94', '#e8dcc8'], { phones: .6, light: .9 }); a.bulbs(-9, 0, 3.7, .6, -7.2, 16, ['#ffd38a', '#ff9f8a', '#9fe0d8']); a.bulbs(0, 9, 3.7, .6, -7.2, 16, ['#ffd38a', '#ff9f8a', '#9fe0d8']);
    a.boards([['COSTA SOLAR', '#ffd9a0'], ['FOMINHA', '#9fe6da'], ['MARÉ ALTA ÀS 20H', '#ff9a86']], { back: '#17414e', painted: true, top: '#a8845c' }); a.pitch({ tex: 'areia', size: 3.2, tint: '#d8b08c', gain: .66, bump: 1.4, line: '#fff3dc', mark: .66, far: '#1c1418' });
  },
  // ---- 5. On top of a building, inside high fences.
  laje(a) {
    a.rim = '#c9d4ff'; a.dust = '#b8b0ba'; a.deckTone = ['#ffe0b8', '#2e2c34', '#5a5660']; a.calmGale = .10; a.mood = mood({ key: '#ffe2c0', power: 3.0, rim: '#9aa8ff', rim2: '#ffb27a', back: 2.8, sky: '#141430', glow: '#4e4274', floor: '#3a3640', fill: .58 });
    a.picture('laje'); a.folk([[-5.2, 5.2, .42, -7.2, 3.5], [-5.2, 5.2, .78, -8.0, 3.0]], ['#b8424a', '#4a6a9a', '#c89a4a', '#6a5a8e', '#d8d0c4'], { phones: .8, light: .86 }); wires(a, -6.5, -13, 13, .66, 5.6, .34, .26); a.boxes([-13, -8.7, -4.3, 0, 4.3, 8.7, 13].map(x => [x, .6, -6.5, .08, 5.1, .08, '#4a505e'] as [number, number, number, number, number, number, string]).concat([[0, 5.6, -6.5, 26, .07, .07, '#4a505e']]));
    // The clothesline is on the match plane, right where the ball crosses it.
    a.boxes([[0, 3.03, -.12, 3.6, .018, .018, '#c8ccd4'], [-1.8, 3.03, -.12, .012, 6, .012, '#6c7482'], [1.8, 3.03, -.12, .012, 6, .012, '#6c7482']]); for (const [x, w, h, c] of [[-1.42, .42, .46, '#a8382c'], [-.88, .36, .34, '#c8a24a'], [-.34, .52, .56, '#6f8ab4'], [.24, .34, .38, '#3a8a6a'], [.78, .46, .50, '#d8d0c0'], [1.36, .40, .42, '#b87a3a']] as [number, number, number, string][]) cloth(a, x, 3.03, -.14, w, h, c, .56);
    a.boards([['LAJE 26', '#ff8a5a'], ['FOMINHA', '#e8dfd0'], ['CUIDADO COM O VARAL', '#7cc0e8']], { back: '#2c2230', painted: true, top: '#5a4a50' }); a.pitch({ tex: 'concreto', size: 3.8, tint: '#c0bcc8', gain: .56, bump: 1, line: '#f2ead8', mark: .60, wet: .9, style: 'laje', extra: '#ff9a3a', far: '#0a0a14' });
  },
  // ---- 6. A station where one train still passes.
  estacao(a) {
    a.rim = '#a8e6dc'; a.deckTone = ['#cfeee6', '#1c2c2c', '#46605a']; a.mood = mood({ key: '#ffe6c0', power: 3.1, rim: '#6ad8c8', rim2: '#ffd08a', back: 2.9, sky: '#0a2022', glow: '#2c6a64', floor: '#2a3a38', fill: .56 });
    a.picture('estacao', -11.6); a.folk([[-11, 11, .80, -8.6, 1.8], [-11, 11, .42, -7.2, 1.8]], ['#33706e', '#4a5a7a', '#8a7a56', '#b8b4a4', '#7a3c3c'], { phones: .5, light: .8 });
    // The train: hidden in the calm, thrown across the hall while the wind blows. Steel, rivets, dirt and lit windows with people in them.
    const train = new Group(), b: any = uv(), u: any = fract(b.x.mul(20)), v: any = b.y, glass: any = smoothstep(.10, .13, u).mul(smoothstep(.86, .83, u)).mul(smoothstep(.46, .48, v)).mul(smoothstep(.80, .78, v)), door: any = step(.955, fract(b.x.mul(5).add(.02))), dirt: any = noise(vec3(b.x.mul(90), v.mul(9), 3)).mul(.5).add(noise(vec3(b.x.mul(18), v.mul(3), 7)).mul(.5)), who: any = smoothstep(.30, .22, abs(u.sub(fract(b.x.mul(20).sub(u).mul(.377)).mul(.5).add(.25))).add(max(float(.62).sub(v), 0).mul(-.4)).add(max(v.sub(.66), 0).mul(4)));
    const paint: any = mix(color('#3a1016'), color('#8a2c26'), smoothstep(.30, .31, v)).mul(smoothstep(.36, .355, v).mul(smoothstep(.335, .34, v)).mul(1.6).add(1)).mul(dirt.mul(.5).add(.9)).mul(smoothstep(1, .84, v).mul(.4).add(.6)), body = flat(vec4((mix(paint, color('#ffd890').mul(1.5).mul(float(1).sub(who.mul(.82))), glass) as any).mul(door.mul(-.5).add(1)).mul(light.dim), 1));
    train.add(at(new Mesh(new PlaneGeometry(26, 2.7), body), 0, 1.7, 0), at(new Mesh(new BoxGeometry(26, .4, .4), flat(vec4((color('#0a0c0c') as any).mul(light.dim), 1))), 0, .2, -.1)); for (const s of [-1, 1]) train.add(at(new Mesh(new IcosahedronGeometry(.2, 2), lamp('#fff2c8', 4)), s * 13.1, 1.1, .1)); train.position.set(60, .2, -9.9); a.add(train); a.moving.push(() => { const k = a.train; train.position.x = k.phase === 'onda' ? k.dir * (-34 + 68 * k.t) : 60; });
    const red = new Mesh(new IcosahedronGeometry(.13, 3), flat(vec4((mix(color('#2fae7a'), mix(color('#3a1010'), color('#ff3a2a'), step(0, sin(time.mul(12)))), max(a.alarm, a.wave)) as any).mul(2.6).mul(light.dim), 1))), red2 = red.clone(); red.material.userData.lamp = true; a.boxes([[-3.4, 0, -6.75, .07, 3.0, .07, '#1a2424'], [3.4, 0, -6.75, .07, 3.0, .07, '#1a2424'], [-3.4, 2.8, -6.78, .42, .56, .2, '#080c0c'], [3.4, 2.8, -6.78, .42, .56, .2, '#080c0c']]); a.add(at(red, -3.4, 3.08, -6.66), at(red2, 3.4, 3.08, -6.66));
    a.boards([['ESTAÇÃO FANTASMA', '#a8e6dc'], ['FOMINHA', '#e8dcc0'], ['OLHE O SINAL', '#ff8a6a']], { back: '#0c2022', top: '#3a5650' }); a.pitch({ tex: 'piso', size: 3.2, tint: '#a8c4bc', gain: .50, bump: .9, line: '#e4f0ea', mark: .56, wet: .8, style: 'ladrilho', far: '#050a0a' }); a.bits('papel', ['#8a9a90', '#6a7a78', '#a89a7a'], 46);
  },
  // ---- 7. A pitch near the peaks, where the ball floats.
  serra(a) {
    a.rim = '#d4e6ff'; a.dust = '#e8f2ff'; a.deckTone = ['#eaf4ff', '#28303c', '#566678']; a.calmGale = .34; a.mood = mood({ key: '#f2ecff', power: 3.1, rim: '#9ac0ff', rim2: '#ffc890', back: 3.0, sky: '#1c2a58', glow: '#5a70a8', floor: '#6a7488', fill: .66 });
    a.picture('serra'); a.folk([[-10, 10, .42, -7.0, 3.0], [-10, 10, .74, -7.8, 2.4]], ['#b84048', '#4a7ab4', '#d8a85a', '#3f8a80', '#dfe4ee'], { phones: .4, light: .9 });
    a.boards([['SERRA DO VENTO', '#cfe4ff'], ['FOMINHA', '#ffd9a0'], ['AR LEVE', '#8fd8d0']], { back: '#232c48', painted: true, top: '#8a98ac' }); a.pitch({ tex: 'neve', size: 3.4, tint: '#7a9a74', gain: .56, bump: 1.2, line: '#f6fbff', mark: .60, style: 'neve', extra: '#c8d6ea', far: '#141c2c' }); a.bits('neve', ['#dbe8fa', '#b8cde8'], 150);
  },
  // ---- 8. Where the sun goes out.
  templo(a) {
    a.rim = '#d3b8ff'; a.dust = '#a48ad0'; a.deckTone = ['#c89aff', '#241e34', '#4c4068']; a.mood = mood({ key: '#ffe0d0', power: 3.0, rim: '#b06aff', rim2: '#e0a0ff', back: 3.4, sky: '#1c0c38', glow: '#6a3a9c', floor: '#3c2e58', fill: .54 });
    a.picture('templo'); a.folk([[-12, 12, .42, -7.1, 2.3], [-12, 12, .78, -7.9, 2.1]], ['#5a3a90', '#3a2a6e', '#8a5ab0', '#c8b8e0', '#6a3a5a'], { phones: 0, light: .74 });
    // The runes answer the eclipse of the place.
    for (const x of [-11.2, 7.6, 11.2]) for (let i = 0; i < 4; i++) { const k: any = a.wave.mul(2.4).add(a.alarm.mul(1.4)), g: any = uv().sub(.5), m = flat(vec4((color('#b070ff') as any).mul(k).mul(light.dim), smoothstep(.5, .0, g.length()).mul(min(k, 1)).mul(.8)), { transparent: true, depthWrite: false }); m.userData.lamp = true; a.add(at(new Mesh(new PlaneGeometry(.7, .8), m), x, 1.6 + i * .8, -9.2)); }
    for (const x of [-5.91, 5.91]) flame(a, x, 2.40, -11.5, '#e08aff', '#7a30ff', 1.15); a.boards([['TEMPLO DO ECLIPSE', '#d3b8ff'], ['FOMINHA', '#ffd9a0'], ['QUANDO O CHÃO ACENDE, A BOLA FLUTUA', '#b08aff']], { back: '#150c28', top: '#4a3a78' });
    a.pitch({ tex: 'pedra', size: 4.4, tint: '#a08cc4', gain: .46, bump: 1.4, line: '#eadfff', mark: .52, style: 'laje', extra: '#9a4aff', far: '#07040f' }); a.bits('brasa', ['#b48aff', '#7a4fd6', '#ffcf8a'], 90);
  },
  // ---- 9. The parade never ends.
  avenida(a) {
    a.rim = '#ff9ad0'; a.dust = '#d0a8c8'; a.deckTone = ['#ffd23d', '#2c1e34', '#6a4470']; a.mood = mood({ key: '#ffe0c8', power: 3.1, rim: '#ff4aa0', rim2: '#48e0d0', back: 3.6, sky: '#200c3c', glow: '#8a2f78', floor: '#4a3058', fill: .56 });
    a.picture('avenida', -21); a.bowl({ tones: ['#d8408a', '#e0a83a', '#3aa88c', '#6a4fd4', '#e0603c', '#e8e0d8'], stand: ['#3a2c50', '#181024'], led: ['#6a1a5a', '#ff4a9a'], phones: 1.4, light: 1 });
    a.boards([['AVENIDA DO CARNAVAL', '#ffd23d'], ['FOMINHA', '#ff8ac0'], ['A BATERIA NÃO PARA', '#7ae0d0']], { back: '#260c38', top: '#a8842e' }); a.pitch({ tex: 'asfalto', size: 3.6, tint: '#b0a4c4', gain: .50, bump: 1, line: '#fff0d8', mark: .62, wet: .7, style: 'confete', far: '#0c0614' }); a.bits('papel', ['#c23a78', '#c79a36', '#2f8f7a', '#5a4ac0'], 110);
  },
  // ---- 10. Above everything, beside the sun.
  coroa(a) {
    a.rim = '#ffe2a0'; a.dust = '#d8bf86'; a.deckTone = ['#ffd878', '#14151c', '#5a4626']; a.mood = mood({ key: '#ffe8bc', power: 3.3, rim: '#ffb848', rim2: '#ffe0a0', back: 3.8, sky: '#1a1424', glow: '#a87428', floor: '#4a3a22', fill: .54 });
    a.picture('coroa'); a.folk([[-12, -5.4, .42, -7.2, 2.3], [5.4, 12, .42, -7.2, 2.3]], ['#c8984a', '#e8dcc0', '#3a3a5a', '#8a5a2c', '#2f5a64'], { phones: 1.6, light: .86 });
    for (const [r, yy, s] of [[9.5, 9.4, .12], [7.2, 8.4, -.17]]) { const ring = new Mesh(new TorusGeometry(r, .05, 6, 90), lamp('#f2c55c', 1.2)); ring.rotation.x = 1.42; a.add(at(ring, 0, yy, -12)); a.moving.push(dt => { ring.rotation.z += dt * s; }); }
    for (const x of [-5, 5]) flame(a, x, 2.52, -11.45, '#ffb040', '#ff4a10', 1.05); a.boards([['COROA SOLAR', '#ffde92'], ['FOMINHA', '#69f5da'], ['DEUS', '#f2c55c']], { back: '#0c0d12', top: '#a87c30' });
    a.pitch({ tex: 'piso', size: 5, tint: '#4a4a5c', gain: .34, bump: .4, line: '#ffe9b8', mark: .55, style: 'obsidiana', far: '#050509' }); a.bits('brasa', ['#ffcf6a', '#f2c55c', '#69f5da'], 90);
  },
  // ---- 11. A glass hall at the bottom of the sea. The prize of the league.
  abissal(a) {
    a.rim = '#9ff0e6'; a.dust = '#d8c89a'; a.deckTone = ['#a8fff0', '#16282c', '#3c6468']; a.mood = mood({ key: '#e8fff4', power: 3.0, rim: '#48e0d0', rim2: '#8ac8ff', back: 3.4, sky: '#063040', glow: '#1c8088', floor: '#3c5450', fill: .66 });
    a.picture('abissal');
    // Shoals between the coral and the open water: every fish turns its flank to the light on its own beat.
    const school = (z: number, y: number, n: number, col: string, speed: number, size: number) => { const g = new Group(); for (let i = 0; i < n; i++) { const p: any = uv().sub(.5).mul(2), bend: any = sin(time.mul(7).add(i * 2.4)).mul(.14).mul(p.x.sub(.3)), y1: any = p.y.add(bend), body: any = float(1).sub(p.x.sub(.18).div(.78).pow(2)).max(0).sqrt().mul(.42), tail: any = smoothstep(-.58, -.98, p.x).mul(.62), d: any = max(body, tail).sub(abs(y1)), m = flat(vec4((mix((color(col) as any).mul(.35), color(col), smoothstep(-.3, .25, y1)) as any).add(smoothstep(.10, .0, abs(y1.sub(.14))).mul(step(-.5, p.x)).mul(sin(time.mul(1.7).add(i * 1.9)).mul(.4).add(.6)).mul(.7)).mul(light.dim), smoothstep(0, .06, d)), { transparent: true, depthWrite: false }), s = size * rnd(.7, 1.25), o = new Mesh(new PlaneGeometry(s, s * .6), m); g.add(at(o, rnd(-4.2, 4.2), rnd(-1, 1), rnd(-.5, .5))); } g.scale.x = Math.sign(speed); g.position.set(rnd(-14, 14), y, z); a.add(g); a.moving.push(dt => { g.position.x += dt * speed; if (Math.abs(g.position.x) > 22) g.position.x = -22 * Math.sign(speed); }); };
    const few = a.dense < 1 ? .5 : 1; school(-22, 5.4, Math.round(13 * few), '#58c8c8', .8, .62); school(-14, 4.2, Math.round(9 * few), '#f0a048', -1.1, .46);
    a.folk([[-11, 11, .42, -7.1, 2.4], [-11, 11, .78, -7.9, 2.1]], ['#2f9aa0', '#d8984a', '#3a5fa4', '#7a5a9a', '#dff0e8'], { phones: .7, light: .84 }); a.boards([['AQUÁRIO REAL', '#9ff0e6'], ['FOMINHA', '#ffcf8a'], ['LIGA', '#5fe0d0']], { back: '#08242c', top: '#a87c3c' });
    a.pitch({ tex: 'areia', size: 3.2, tint: '#9ac0a8', gain: .56, bump: 1.4, line: '#eafff8', mark: .60, far: '#04161a' }); a.bits('brasa', ['#8fe8dc', '#5fb8c0', '#c8fff4'], 90);
  },
};
