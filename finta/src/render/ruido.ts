// Noise from a small tile painted once. It costs one read of a texture where the usual function costs a hundred lines of shader, and the first picture of a place comes much sooner.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';

const N = 256, CELLS = 32, tile = (() => {
  let s = 9241; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, data = new Uint8Array(N * N * 4), fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let c = 0; c < 4; c++) {
    const g = Array.from({ length: CELLS * CELLS }, () => { const a = rnd() * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }), at = (i: number, j: number, x: number, y: number) => { const v = g[(j % CELLS) * CELLS + i % CELLS]; return v[0] * x + v[1] * y; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * CELLS, v = y / N * CELLS, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = fade(a), q = fade(b), top = at(i, j, a, b) * (1 - p) + at(i + 1, j, a - 1, b) * p, low = at(i, j + 1, a, b - 1) * (1 - p) + at(i + 1, j + 1, a - 1, b - 1) * p; data[(y * N + x) * 4 + c] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, (top * (1 - q) + low * q) * 1.35))); }
  }
  const t = new DataTexture(data, N, N, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
// p.xy is the place, p.z the time or the layer: two sheets slide in opposite ways, so it changes instead of only moving. From -1 to 1, one bump per unit.
export const noise = (p: any): any => { const v: any = p, a: any = texture(tile, v.xy.div(CELLS).add(v.z.mul(vec2(.0137, .0091)))).r, b: any = texture(tile, v.xy.div(CELLS).add(v.z.mul(vec2(-.0113, .0127))).add(vec2(.37, .71))).g; return a.add(b).sub(1).mul(1.15); };
