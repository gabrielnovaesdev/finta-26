// The making of the cloth: folds, seams, stitches and knit. One grey sheet per kind of piece, shared by everyone; 128 is flat.
import { CanvasTexture } from 'three/webgpu';
type C = CanvasRenderingContext2D; const TAU = Math.PI * 2, S = 1024, FRONT = S / 2;
const torso = (y: number) => (1 - (y - .42) / .38 * .7) * S, sleeveY = (s: number) => (1 - (.72 + .28 * s)) * S;
const made: Record<string, CanvasTexture> = {};
const grey = (k: number, a = 1) => `rgba(${k},${k},${k},${a})`;
function sheet(id: string, w: number, h: number, draw: (c: C) => void) {
  if (made[id]) return made[id]; const el = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = el.getContext('2d')!; c.fillStyle = grey(128); c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; draw(c);
  const t = made[id] = new CanvasTexture(el); t.flipY = false; t.anisotropy = 8; return t;
}
// A fold drawn as a brush would: thin at the ends, thick in the middle, with a lit lip beside it.
function fold(c: C, x0: number, y0: number, x1: number, y1: number, bend: number, wide: number, dark = 96) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, stroke = (off: number, w: number, k: number) => { c.fillStyle = grey(k); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx * (bend + off + w), my + ny * (bend + off + w), x1, y1); c.quadraticCurveTo(mx + nx * (bend + off - w), my + ny * (bend + off - w), x0, y0); c.fill(); };
  stroke(-wide * .9, wide * .55, 146); stroke(0, wide, dark);
}
const stitch = (c: C, pts: [number, number][], k = 100) => { c.strokeStyle = grey(k); c.lineWidth = 2.4; c.setLineDash([9, 6]); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]); };
function knit(c: C, w: number, h: number, step: number, a: number) { c.lineWidth = 1; for (const [k, o] of [[90, 0], [160, 1]]) { c.strokeStyle = grey(k, a); c.beginPath(); for (let i = -h; i < w; i += step) { c.moveTo(i + o * step / 2, 0); c.lineTo(i + h * .5 + o * step / 2, h); } c.stroke(); } }
export const shirtRelief = () => sheet('camisa', S, S, c => {
  knit(c, S, S, 6, .20);
  for (const x of [S * .25, S * .75]) { for (let k = 0; k < 26; k++) for (let i = -3; i <= 3; i++) { c.fillStyle = grey(112); c.beginPath(); c.arc(x + i * 10 + (k % 2) * 5, torso(.68) + k * 26, 2.2, 0, TAU); c.fill(); } c.strokeStyle = grey(104); c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 40, torso(.70)); c.lineTo(x + s * 46, torso(.43)); c.stroke(); } }
  const drape = (mid: number, k: number) => {
    for (const s of [-1, 1]) { fold(c, mid + s * 226, torso(.712), mid + s * 92, torso(.640), s * -20, 11 * k); fold(c, mid + s * 232, torso(.690), mid + s * 128, torso(.600), s * -16, 9 * k, 104); fold(c, mid + s * 236, torso(.565), mid + s * 116, torso(.520), s * 18, 11 * k); fold(c, mid + s * 232, torso(.535), mid + s * 96, torso(.476), s * 14, 9 * k, 102); fold(c, mid + s * 214, torso(.505), mid + s * 150, torso(.447), s * 10, 7 * k, 106); }
    fold(c, mid - 66, torso(.492), mid + 74, torso(.480), 16, 7 * k, 106); fold(c, mid + 30, torso(.470), mid - 104, torso(.462), -12, 6 * k, 108);
  }; drape(FRONT, 1); drape(0, 1.15); drape(S, 1.15);
  for (const x of [FRONT, 0, S]) { stitch(c, [[x - 250, torso(.728)], [x - 120, torso(.742)]]); stitch(c, [[x + 120, torso(.742)], [x + 250, torso(.728)]]); }
  stitch(c, [[0, torso(.4495)], [S, torso(.4495)]]); stitch(c, [[0, torso(.4465)], [S, torso(.4465)]]);
  let g = c.createLinearGradient(0, torso(.47), 0, torso(.42)); g.addColorStop(0, grey(128, 0)); g.addColorStop(1, grey(92, .8)); c.fillStyle = g; c.fillRect(0, torso(.47), S, S);
  for (let i = 0; i < 5; i++) { const x = i * 205 + 60; fold(c, x, sleeveY(.16), x + 96, sleeveY(.44), 14, 7, 104); fold(c, x + 110, sleeveY(.60), x + 30, sleeveY(.34), -10, 6, 108); }
  stitch(c, [[0, sleeveY(.80)], [S, sleeveY(.80)]]); g = c.createLinearGradient(0, sleeveY(.02), 0, sleeveY(.22)); g.addColorStop(0, grey(96, .7)); g.addColorStop(1, grey(128, 0)); c.fillStyle = g; c.fillRect(0, sleeveY(.22), S, sleeveY(.0) - sleeveY(.22));
});
export const shortRelief = () => sheet('short', 512, 512, c => {
  knit(c, 512, 512, 5, .18); const y = (h: number) => (1 - (h - .31) / .25) * 512;
  for (const mid of [0, 256, 512]) for (const s of [-1, 1]) { fold(c, mid + s * 8, y(.455), mid + s * 92, y(.425), s * 10, 6); fold(c, mid + s * 14, y(.43), mid + s * 84, y(.385), s * 8, 5, 104); fold(c, mid + s * 108, y(.49), mid + s * 60, y(.455), s * 8, 5, 106); }
  for (const x of [98, 158, 354, 414]) stitch(c, [[x, y(.52)], [x, y(.35)]]); stitch(c, [[0, y(.351)], [512, y(.351)]]); for (let x = 4; x < 512; x += 10) { c.fillStyle = grey(108); c.fillRect(x, y(.535), 4, 24); }
  const g = c.createLinearGradient(0, y(.365), 0, y(.335)); g.addColorStop(0, grey(128, 0)); g.addColorStop(1, grey(88, .8)); c.fillStyle = g; c.fillRect(0, y(.365), 512, 200);
});
export const sockRelief = () => sheet('meia', 256, 256, c => { for (let x = 0; x < 256; x += 8) { c.fillStyle = grey(114, .8); c.fillRect(x, 60, 3, 196); } for (const [a, b, h] of [[20, 120, 206], [130, 236, 214], [70, 180, 190]]) fold(c, a, h, b, h - 10, 6, 4, 104); const g = c.createLinearGradient(0, 170, 0, 256); g.addColorStop(0, grey(128, 0)); g.addColorStop(1, grey(90, .7)); c.fillStyle = g; c.fillRect(0, 170, 256, 86); });
export const bootRelief = () => sheet('chuteira', 512, 256, c => {
  const X = (z: number) => (z + .06) / .18 * 512, Y = (h: number) => (1 - h / .09) * 256, line = (p: [number, number][], k = 98, w = 4) => { c.strokeStyle = grey(k); c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b))); c.stroke(); };
  for (let i = 0; i < 9; i++) line([[.040 + i * .0052, .044 - i * .0022], [.036 + i * .0066, .012]], 112, 3); // strike zone ribs
  line([[-.022, .050], [-.018, .030], [-.026, 0]]); line([[.020, .052], [.034, .030], [.030, .004]], 104); line([[.086, .042], [.080, .02], [.090, 0]]);
  stitch(c, [[X(-.016), Y(.048)], [X(-.012), Y(.030)], [X(-.020), Y(.004)]]); stitch(c, [[X(.026), Y(.052)], [X(.040), Y(.030)], [X(.036), Y(.004)]]);
  for (let i = 0; i < 24; i++) { c.fillStyle = grey(110); c.beginPath(); c.arc(X(.092 + (i % 4) * .006), Y(.006 + Math.floor(i / 4) * .006), 2.6, 0, TAU); c.fill(); }
});
// Where the finish goes, read from the drawn sheet: red where it is the ground colour, green where it is the colour of the drawing.
export function zones(map: CanvasTexture, main: string, trim: string, all: boolean, old?: CanvasTexture) {
  const src = map.image as HTMLCanvasElement, w = src.width / 2, h = src.height / 2, el = (old?.image as HTMLCanvasElement) ?? Object.assign(document.createElement('canvas'), { width: w, height: h }), c = el.getContext('2d', { willReadFrequently: true })!; c.globalCompositeOperation = 'copy'; c.drawImage(src, 0, 0, w, h); c.globalCompositeOperation = 'source-over';
  const img = c.getImageData(0, 0, w, h), d = img.data, rgb = (s: string) => { const n = parseInt(s.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, a = rgb(main), b = rgb(trim), near = (i: number, k: number[], lo: number, hi: number) => { const q = Math.hypot(d[i] - k[0], d[i + 1] - k[1], d[i + 2] - k[2]); return q <= lo ? 255 : q >= hi ? 0 : 255 * (hi - q) / (hi - lo); };
  const gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lo = Math.min(34, gap * .3), hi = Math.min(78, gap * .5);
  for (let i = 0; i < d.length; i += 4) { const g = near(i, b, lo, hi), r = Math.min(255 - g, near(i, a, lo, hi)); d[i] = r; d[i + 1] = g; d[i + 2] = 0; d[i + 3] = 255; } c.putImageData(img, 0, 0); void all;
  const t = old ?? new CanvasTexture(el); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t;
}
