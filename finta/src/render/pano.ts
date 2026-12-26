// Cloth, boots and faces drawn from data. A new shirt is one entry in SHIRTS or one palette row: no new model.
import { CanvasTexture, SRGBColorSpace } from 'three/webgpu';
import type { Mood } from './clips.ts';
import * as KIT from '../data/kit.ts';
import type { Look } from '../data/kit.ts';
import * as WEAR from '../data/wardrobe.ts';
import { finishOf, type Finishes } from '../data/acabamentos.ts';
import { zones } from './relevo.ts';

type C = CanvasRenderingContext2D;
const GOLD = '#f2c55c', HALO = '#45ffe1', TAU = Math.PI * 2;
export function sheet(w: number, h: number, draw: (c: C) => void, old?: CanvasTexture) {
  const el = (old?.image as HTMLCanvasElement) ?? Object.assign(document.createElement('canvas'), { width: w, height: h }), c = el.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); draw(c);
  const t = old ?? new CanvasTexture(el); t.flipY = false; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const tintOf = (hex: string, k: number) => { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
};
export function sun(c: C, x: number, y: number, r: number, col: string, core: string) {
  c.save(); c.translate(x, y); c.fillStyle = col;
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, l = i % 4 === 0 ? 2.05 : i % 2 ? 1.34 : 1.62, w = .16; c.beginPath(); c.moveTo(Math.cos(a - w) * r * 1.02, Math.sin(a - w) * r * 1.02); c.lineTo(Math.cos(a) * r * l, Math.sin(a) * r * l); c.lineTo(Math.cos(a + w) * r * 1.02, Math.sin(a + w) * r * 1.02); c.fill(); }
  c.beginPath(); c.arc(0, 0, r * 1.06, 0, TAU); c.fill(); c.fillStyle = core; c.beginPath(); c.arc(0, 0, r * .74, 0, TAU); c.fill(); c.restore();
}

// ---- shirt: 1024 square. Torso below, front in the middle; the two sleeves on top.
const S = 1024, FRONT = S / 2, yOf = (v: number) => (1 - v) * S, torso = (y: number) => yOf((y - .42) / .38 * .7), sleeveY = (s: number) => yOf(.72 + .28 * s), SQ = .80;
const squash = (c: C, x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); c.scale(SQ, 1); f(); c.restore(); };
const GODS = { sol: { base: '#141826', deep: '#0d101b', metal: GOLD, light: HALO, dim: '#1c8f80', core: '#05060b' }, lua: { base: '#10131d', deep: '#090b12', metal: '#e4ecfa', light: '#8fa6ff', dim: '#4a5cc0', core: '#07090f' } };
export function moon(c: C, x: number, y: number, r: number, col: string, core: string) { c.save(); c.translate(x, y); c.rotate(-.5); c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.fill(); c.fillStyle = core; c.beginPath(); c.arc(r * .42, -r * .12, r * 1.12, 0, TAU); c.fill(); c.fillStyle = col; for (const [a, b, s] of [[.62, -.2, .16], [1.0, .28, .1], [.42, .34, .08]]) { c.beginPath(); c.arc(a * r, b * r, s * r, 0, TAU); c.fill(); } c.restore(); }
const rnd = (seed: number) => () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
// Every pattern paints the whole sheet and repeats at its sides, so no seam shows at the back.
function pattern(c: C, kind: string, main: string, trim: string, third: string) {
  const r = rnd(4711), top = torso(.79); c.fillStyle = trim; c.strokeStyle = trim; c.lineJoin = c.lineCap = 'round';
  const path = (pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  switch (kind) {
    case 'listras': for (let i = 0; i < 16; i += 2) c.fillRect(i * 64 + 32, top, 64, S); break;
    case 'pinos': for (let i = 0; i < 32; i++) c.fillRect(i * 32 + 13, 0, 5, S); break;
    case 'aneis': for (let y = torso(.70); y < S; y += 124) c.fillRect(0, y, S, 58); c.fillRect(0, sleeveY(.62), S, 40); break;
    case 'xadrez': for (let i = 0; i < 20; i++) for (let k = 0; k < 12; k++) if ((i + k) % 2) c.fillRect(i * 51.2, 306 + k * 62, 51.2, 62); break;
    case 'faixa': path([[FRONT - 250, torso(.76)], [FRONT - 130, torso(.78)], [FRONT + 250, torso(.45)], [FRONT + 130, torso(.43)]]); break;
    case 'pala': c.lineWidth = 9; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(FRONT + k * 70, torso(.742)); c.quadraticCurveTo(FRONT + k * 150, torso(.700), FRONT + k * 236, torso(.640)); c.stroke(); } break;
    case 'meio': c.fillRect(0, torso(.655), S, torso(.575) - torso(.655)); break;
    case 'metades': c.fillRect(FRONT, 0, S / 2, S); break;
    case 'dupla': for (const x of [FRONT - 62, FRONT + 26, -14, S - 14, 74 - 14]) c.fillRect(x, top, 36, S); c.fillRect(S - 88, top, 36, S); break;
    case 'degrade': { const g = c.createLinearGradient(0, torso(.72), 0, torso(.43)); g.addColorStop(0, main); g.addColorStop(1, trim); c.fillStyle = g; c.fillRect(0, torso(.72), S, S); const h = c.createLinearGradient(0, sleeveY(.1), 0, sleeveY(1)); h.addColorStop(0, main); h.addColorStop(1, trim); c.fillStyle = h; c.fillRect(0, 0, S, yOf(.72)); break; }
    case 'zigue': c.lineWidth = 20; for (const [y, col] of [[.69, trim], [.655, third], [.62, trim], [.50, third], [.47, trim]] as [number, string][]) { c.strokeStyle = col; c.beginPath(); for (let i = -1; i <= 33; i++) c.lineTo(i * 32, torso(y) + (i % 2 ? 26 : -26)); c.stroke(); } c.strokeStyle = trim; c.beginPath(); for (let i = -1; i <= 33; i++) c.lineTo(i * 32, sleeveY(.72) + (i % 2 ? 16 : -16)); c.stroke(); break;
    case 'ondas': for (let k = 0; k < 5; k++) { const y = torso(.60 - k * .045), n = 8; c.fillStyle = k % 2 ? main : trim; c.beginPath(); c.moveTo(0, S); for (let i = 0; i <= 128; i++) c.lineTo(i * 8, y + Math.sin(i / 128 * TAU * n + k * 1.3) * 22 - Math.abs(Math.sin(i / 128 * TAU * n / 2 + k)) * 16); c.lineTo(S, S); c.fill(); } break;
    case 'losangos': for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { const x = i * 128 + (k % 2) * 64, y = k * 118; c.fillStyle = [trim, third, trim, '#22c08a'][(i * 2 + k) % 4]; path([[x, y - 112], [x + 62, y], [x, y + 112], [x - 62, y]]); } break;
    case 'bolas': for (let i = 0; i < 12; i++) for (let k = 0; k < 13; k++) { c.fillStyle = (i + k) % 3 ? trim : third; c.beginPath(); c.arc(i * 85.33 + (k % 2) * 42.6, k * 80 + 20, 19, 0, TAU); c.fill(); } break;
    case 'estrelas': for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, s = 6 + r() * r() * 26; c.globalAlpha = .5 + r() * .5; for (const dx of [-S, 0, S]) path([0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * TAU / 8, l = k % 2 ? s * .22 : s; return [x + dx + Math.sin(a) * l * SQ, y + Math.cos(a) * l]; })); } c.globalAlpha = 1; break;
    case 'orbita': c.lineWidth = 12; for (const x of [FRONT, 0, S]) for (const q of [.5, -.5]) { c.beginPath(); c.ellipse(x, torso(.60), 190, 66, q, 0, TAU); c.stroke(); } break;
    case 'chamas': for (const [col, h, n, o] of [[trim, 330, 11, 0], [main === '#000000' ? tintOf(trim, -.2) : tintOf(trim, .45), 200, 13, .4]] as [string, number, number, number][]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, S); for (let i = 0; i <= n; i++) { const x = i * S / n, l = h * (.62 + .38 * Math.sin((i % n) * 2.4 + o)); c.quadraticCurveTo(x - S / n * .72, S - l * .35, x - S / n * .42, S - l); c.quadraticCurveTo(x - S / n * .22, S - l * .4, x, S - h * .16); } c.lineTo(S, S); c.fill(); } break;
    case 'rede': c.lineWidth = 6; for (let i = 0; i < 8; i++) { const x = i * 128; c.beginPath(); c.moveTo(x, S); c.lineTo(x, torso(.55 + (i % 3) * .03)); c.lineTo(x + 58, torso(.60 + (i % 2) * .05)); c.lineTo(x + 58, torso(.70)); c.stroke(); c.beginPath(); c.arc(x + 58, torso(.70), 12, 0, TAU); c.fill(); } break;
    case 'grade': c.lineWidth = 6; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 64, torso(.60)); c.lineTo(i * 64, S); c.stroke(); } for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(0, torso(.60) + k * k * 11); c.lineTo(S, torso(.60) + k * k * 11); c.stroke(); } for (const x of [FRONT, 0, S]) { const g = c.createLinearGradient(0, torso(.71), 0, torso(.60)); g.addColorStop(0, '#ffe14d'); g.addColorStop(1, trim); c.fillStyle = g; c.beginPath(); c.arc(x, torso(.60), 104 * SQ, Math.PI, 0); c.fill(); } break;
    case 'luzes': c.lineWidth = 16; for (let i = 0; i < 4; i++) for (const o of [0, 512]) { c.strokeStyle = i % 2 ? '#ff3fa4' : trim; c.beginPath(); c.moveTo(o + 60 + i * 44, torso(.78)); c.lineTo(o + 60 + i * 44, torso(.62)); c.lineTo(o + 230 + i * 44, torso(.52)); c.lineTo(o + 230 + i * 44, S); c.stroke(); } break;
    case 'chapas': for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { const x = i * 128, y = 300 + k * 124; c.fillStyle = tintOf(main, (r() - .5) * .34); c.fillRect(x + 4, y + 4, 120, 116); c.fillStyle = trim; for (const [a, b] of [[16, 16], [112, 16], [16, 108], [112, 108]]) { c.beginPath(); c.arc(x + a, y + b, 6, 0, TAU); c.fill(); } } break;
    case 'grafite': for (const [x, y, s, col] of [[FRONT - 120, .60, 1, trim], [FRONT + 70, .50, .8, '#4aa3df'], [60, .55, 1, third], [S - 90, .50, .9, trim]] as [number, number, number, string][]) { c.strokeStyle = col; c.lineWidth = 34 * s; c.beginPath(); c.moveTo(x - 90 * s, torso(y)); c.bezierCurveTo(x - 20 * s, torso(y) - 150 * s, x + 40 * s, torso(y) + 130 * s, x + 110 * s, torso(y) - 40 * s); c.stroke(); c.lineWidth = 8; for (const d of [-40, 14, 70]) { c.beginPath(); c.moveTo(x + d * s, torso(y)); c.lineTo(x + d * s, torso(y) + (60 + r() * 90) * s); c.stroke(); } } break;
    case 'pipas': for (let i = 0; i < 7; i++) { const x = 70 + i * 146, y = torso(.67 - (i * 3 % 5) * .046); c.fillStyle = i % 2 ? trim : third; path([[x, y - 56], [x + 44, y], [x, y + 74], [x - 44, y]]); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y + 74); c.bezierCurveTo(x + 40, y + 120, x - 40, y + 160, x + 10, y + 220); c.stroke(); } break;
    case 'cacos': for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, s = 40 + r() * 110, a = r() * 6; c.fillStyle = i % 3 ? tintOf(main, .12 + r() * .2) : trim; for (const dx of [-S, 0, S]) path([[x + dx + Math.cos(a) * s, y + Math.sin(a) * s], [x + dx + Math.cos(a + 2) * s * .4, y + Math.sin(a + 2) * s * .4], [x + dx + Math.cos(a + 3.6) * s * .7, y + Math.sin(a + 3.6) * s * .7]]); } break;
    case 'escamas': c.lineWidth = 8; for (let k = 0; k < 18; k++) for (let i = 0; i < 17; i++) { c.beginPath(); c.arc(i * 64 + (k % 2) * 32, k * 62, 32, 0, Math.PI); c.stroke(); } break;
    case 'folhas': for (let i = 0; i < 22; i++) { const x = r() * S, y = torso(.60) + r() * 460, a = r() * 6, s = 44 + r() * 34; c.fillStyle = i % 3 ? tintOf(main, i % 2 ? -.35 : .28) : trim; for (const dx of [-S, 0, S]) { c.save(); c.translate(x + dx, y); c.rotate(a); c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * .6, 0, 0, s); c.quadraticCurveTo(-s * .6, 0, 0, -s); c.fill(); c.restore(); } } break;
    case 'campeao': c.fillRect(0, torso(.535), S, 14); c.fillRect(0, torso(.520), S, 34); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const a = .5 + i * .36; c.save(); c.translate(FRONT + k * Math.sin(a) * 118 * SQ, torso(.655) + Math.cos(a) * 118); c.rotate(-k * (a + .9)); c.beginPath(); c.ellipse(0, 0, 11, 30, 0, 0, TAU); c.fill(); c.restore(); } break;
  }
}
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
export function crest(c: C, look: Look, x: number, y: number, k: number) {
  const o = WEAR.crestOf(look); c.save(); c.translate(x, y); c.scale(k, k); const p = new Path2D(WEAR.CREST_SHAPES[o.shape]); c.fillStyle = o.a; c.fill(p); c.lineWidth = 4; c.strokeStyle = o.b; c.stroke(p); c.fillStyle = o.b; c.fill(new Path2D(WEAR.CREST_SYMBOLS[o.symbol]), 'evenodd'); c.restore();
}
function godLines(c: C, col: string, w: number) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const mid of [FRONT, 0, S]) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(mid + k * 210, torso(.722)); c.lineTo(mid + k * 176, torso(.655)); c.lineTo(mid + k * 150, torso(.585)); c.lineTo(mid + k * 178, torso(.452)); c.stroke(); }
}
export interface Sheets { map: CanvasTexture; glow: CanvasTexture; zones?: CanvasTexture }
// A living gradient paints the ground by itself: the still one would only fight with it.
const ground = (pat: string, fin?: Finishes) => fin?.main && ['degrade', 'chamas'].includes(pat) && !fin.trim ? 'liso' : pat;
export function shirt(look: Look, old?: Sheets) {
  const spec = WEAR.shirtOf(look), g = spec.god ? GODS[spec.god] : null, [main, trim, third] = g ? [g.base, g.metal, g.base] : spec.c, mark = spec.god === 'lua' ? moon : sun, fin = finishOf('clothes', look.clothes), pat = ground(spec.pat, fin), num = String(look.num ?? 10), name = String(look.name ?? '').toUpperCase().slice(0, 12);
  const map = sheet(S, S, c => {
    c.fillStyle = main; c.fillRect(0, 0, S, S); if (!g) pattern(c, pat, main, trim, third);
    if (!g && ['liso', 'pala', 'listras', 'xadrez', 'faixa', 'meio'].includes(spec.pat)) for (const x of [S * .25, S * .75]) { // side panels with piping
      c.fillStyle = main; c.beginPath(); c.ellipse(x, torso(.715), 104, torso(.60) - torso(.715), 0, 0, 7); c.fill(); // under the arm the cloth is plain: the seam with the sleeve does not cut a stripe
      c.fillStyle = tintOf(main, -.12); c.beginPath(); c.moveTo(x - 20, torso(.70)); c.quadraticCurveTo(x - 8, torso(.6), x - 40, torso(.42)); c.lineTo(x + 40, torso(.42)); c.quadraticCurveTo(x + 8, torso(.6), x + 20, torso(.70)); c.fill();
      c.strokeStyle = trim; c.lineWidth = 7; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + 13 * k, torso(.60)); c.quadraticCurveTo(x + 12 * k, torso(.54), x + 40 * k, torso(.42)); c.stroke(); }
    }
    c.fillStyle = trim; if (spec.cut !== 'regata') c.fillRect(0, sleeveY(1), S, sleeveY(.86) - sleeveY(1)); if (!g) { c.fillStyle = tintOf(main, -.16); c.fillRect(0, torso(.4475), S, 5); }
    const ink = lum(main) > .62 ? '#0c142e' : '#ffffff', rim = lum(trim) - lum(main) > .25 && ink === '#ffffff' || Math.abs(lum(trim) - lum(main)) < .18 ? (ink === '#ffffff' ? '#0c142e' : '#ffffff') : trim;
    const text = (s: string, x: number, y: number, size: number, wide = 999) => squash(c, x, y, () => { c.font = `${size}px "Fominha Letreiro", Impact, sans-serif`; const w = c.measureText(s).width; if (w > wide) c.scale(wide / w, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .15; c.strokeStyle = rim; c.strokeText(s, 0, 0); c.fillStyle = ink; c.fillText(s, 0, 0); });
    if (g) { // obsidian: panels, metal yoke and hem, the star on the chest and a small one on each sleeve
      for (const mid of [FRONT, 0, S]) { c.fillStyle = g.deep; c.beginPath(); c.moveTo(mid - 210, torso(.722)); c.lineTo(mid - 150, torso(.585)); c.lineTo(mid - 178, torso(.43)); c.lineTo(mid + 178, torso(.43)); c.lineTo(mid + 150, torso(.585)); c.lineTo(mid + 210, torso(.722)); c.fill(); }
      c.fillStyle = g.metal; c.fillRect(0, torso(.4565), S, 26);
      for (const k of [-1, 1]) { c.beginPath(); c.moveTo(FRONT + k * 66, torso(.748)); c.lineTo(FRONT + k * 246, torso(.668)); c.lineTo(FRONT + k * 246, torso(.654)); c.lineTo(FRONT + k * 78, torso(.728)); c.fill(); }
      squash(c, FRONT, torso(.655), () => mark(c, 0, 0, 46, g.metal, g.core)); for (const x of [512, 0, 1024]) squash(c, x, sleeveY(.45), () => mark(c, 0, 0, 21, g.metal, g.core));
      godLines(c, g.light, 11); for (const x of [0, S]) { squash(c, x, torso(.70), () => mark(c, 0, 0, 34, g.metal, g.core)); c.font = '200px "Fominha Letreiro"'; squash(c, x, torso(.585), () => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '220px "Fominha Letreiro", Impact, sans-serif'; c.fillStyle = g.metal; c.fillText(num, 0, 0); }); }
      return;
    }
    if (spec.pat !== 'campeao') text(num, FRONT, torso(.605), spec.cut === 'polo' ? 130 : 150); else text(num, FRONT, torso(.655), 120);
    for (const x of [0, S]) { text(num, x, torso(name ? .605 : .625), name ? 270 : 300, 340); if (name) text(name, x, torso(.698), 74, 330); }
    squash(c, FRONT + 112, torso(.700), () => crest(c, look, 0, 0, 1.12));
  }, old?.map);
  const glow = sheet(S, S, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S);
    if (g) { godLines(c, g.dim, 9); squash(c, FRONT, torso(.655), () => mark(c, 0, 0, 46, tintOf(g.metal, -.5), '#000')); } else if (spec.glow) { pattern(c, spec.pat, '#000000', tintOf(trim, -.62).startsWith('rgb') ? hex(trim, -.62) : trim, '#000000'); c.fillStyle = '#000'; for (const x of [FRONT, 0, S]) c.fillRect(x - 78, torso(.655), 156, torso(.555) - torso(.655)); }
  }, old?.glow);
  return { map, glow, main, trim, lit: !!g || !!spec.glow && !fin?.trim, cut: spec.cut, god: spec.god, fin, zones: fin ? zones(map, main, trim, true, old?.zones) : old?.zones };
}
const hex = (h: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 + k)).toString(16).padStart(2, '0')).join('');

// ---- shorts: seam at the back, sides at a quarter and three quarters.
export function shorts(look: Look, old?: Sheets) {
  const spec = WEAR.shortsOf(look), fin = finishOf('shorts', look.shorts), g = spec.god ? GODS[spec.god] : null, y = (h: number) => (1 - (h - .31) / .25) * 512, base = g ? g.base : spec.c[0], seam = g ? g.metal : spec.c[1];
  const draw = (c: C, base: string, seam: string) => {
    const cell = (f: () => void) => { c.save(); c.scale(.5, .5); f(); c.restore(); }; c.fillStyle = base; c.fillRect(0, 0, 512, 512); c.fillStyle = seam;
    switch (spec.pat) {
      case 'lateral': for (const x of [128, 384]) c.fillRect(x - 24, 0, 48, 512); break; case 'dupla': for (const x of [128, 384]) { c.fillRect(x - 30, 0, 20, 512); c.fillRect(x + 10, 0, 20, 512); } break;
      case 'xadrez': for (let i = 0; i < 16; i++) for (let k = 0; k < 16; k++) if ((i + k) % 2) c.fillRect(i * 32, k * 32, 32, 32); break;
      case 'tigre': for (let i = 0; i < 26; i++) { const x = i % 2 ? 128 : 384, yy = i * 20, s = i % 4 < 2 ? 1 : -1; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + s * 60, yy + 4, x + s * 104, yy + 26); c.quadraticCurveTo(x + s * 56, yy + 20, x, yy + 15); c.fill(); } break;
      case 'lado': case 'liso': for (const x of [128, 384]) { c.fillRect(x - 13, 0, 9, 512); c.fillRect(x + 4, 0, 9, 512); } break; default: cell(() => pattern(c, spec.pat, base, seam, seam));
    }
  };
  const map = sheet(512, 512, c => {
    if (g) { c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (const x of [128, 384]) { c.fillStyle = g.deep; c.fillRect(x - 26, 0, 52, 512); } c.fillStyle = g.metal; c.fillRect(0, y(.347), 512, 22); (spec.god === 'lua' ? moon : sun)(c, 318, y(.385), 15, g.metal, g.core); c.fillStyle = g.light; for (const x of [128, 384]) { c.fillRect(x - 27, 0, 5, y(.349)); c.fillRect(x + 22, 0, 5, y(.349)); } }
    else { draw(c, base, seam); c.fillStyle = tintOf(base, -.2); c.fillRect(0, y(.3445), 512, 5); }
    c.strokeStyle = tintOf(base, -.28); c.lineWidth = 5; c.beginPath(); c.moveTo(256, 0); c.lineTo(256, y(.42)); c.stroke();
    if (!g) { c.save(); c.translate(322, y(.372)); c.font = '44px "Fominha Letreiro", Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = lum(base) > .5 ? '#ffffff' : '#0c142e'; c.strokeText(String(look.num ?? 10), 0, 0); c.fillStyle = lum(base) > .5 ? '#0c142e' : '#ffffff'; c.fillText(String(look.num ?? 10), 0, 0); c.restore(); }
  }, old?.map);
  const glow = sheet(512, 512, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); if (g) { c.fillStyle = g.dim; for (const x of [128, 384]) { c.fillRect(x - 27, 0, 5, y(.349)); c.fillRect(x + 22, 0, 5, y(.349)); } } else if (spec.glow) draw(c, '#000000', hex(seam, -.62)); }, old?.glow);
  return { map, glow, base, lit: !!g || !!spec.glow && !fin?.trim, fin, zones: fin ? zones(map, base, seam, true, old?.zones) : old?.zones };
}
export function sock(look: Look, old?: CanvasTexture) {
  const { base, bars } = WEAR.sockOf(look), y = (h: number) => (1 - (h - .05) / .17) * 256;
  return { base, map: sheet(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256); const n = bars.length, step = n > 3 ? .034 : n > 2 ? .0125 : .020; bars.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, y((n > 2 ? .2125 : .206) - i * step), 256, n > 3 ? 24 : n > 2 ? 11 : i ? 8 : 22); });
    c.strokeStyle = lum(base) > .5 ? tintOf(base, -.12) : tintOf(base, .12); c.lineWidth = 3; if (n < 4) for (let x = 8; x < 256; x += 16) { c.beginPath(); c.moveTo(x, y(.168)); c.lineTo(x, y(.075)); c.stroke(); }
  }, old) };
}
export function boot(look: Look, old?: CanvasTexture, oldZones?: CanvasTexture) {
  const b = WEAR.bootOf(look.shoes), g = b.god ? GODS[b.god] : null, second = b.accent || tintOf(b.base, -.34);
  const X = (z: number) => (z + .06) / .18 * 512, Y = (h: number) => (1 - h / .09) * 256;
  const fin = finishOf('shoes', look.shoes), map = sheet(512, 256, c => {
    c.fillStyle = b.base; c.fillRect(0, 0, 512, 256);
    // Heel cup, toe cap and one flame along the side. No shape of a real brand.
    c.fillStyle = second; c.beginPath(); c.moveTo(X(-.06), Y(.05)); c.quadraticCurveTo(X(-.03), Y(.048), X(-.022), Y(0)); c.lineTo(X(-.06), Y(0)); c.fill();
    c.beginPath(); c.moveTo(X(-.004), Y(.020)); c.quadraticCurveTo(X(.030), Y(.026), X(.072), Y(.041)); c.quadraticCurveTo(X(.045), Y(.022), X(.030), Y(.012)); c.fill();
    c.fillStyle = g ? g.deep : tintOf(b.base, -.16); c.beginPath(); c.moveTo(X(.086), Y(.06)); c.quadraticCurveTo(X(.078), Y(.02), X(.090), Y(0)); c.lineTo(X(.12), Y(0)); c.lineTo(X(.12), Y(.06)); c.fill();
    // A second blade and a small star near the heel.
    c.fillStyle = second; c.beginPath(); c.moveTo(X(.004), Y(.010)); c.quadraticCurveTo(X(.030), Y(.013), X(.058), Y(.022)); c.quadraticCurveTo(X(.036), Y(.010), X(.026), Y(.004)); c.fill(); c.save(); c.translate(X(-.040), Y(.030)); c.scale(1.1, 1.1); c.fillStyle = b.base; c.fill(new Path2D('M0 -13L3.4 -4L13 -4L5.2 2L8 11L0 5.4L-8 11L-5.2 2L-13 -4L-3.4 -4Z')); c.restore();
    if (g) { c.strokeStyle = g.light; c.lineWidth = 5; c.beginPath(); c.moveTo(X(-.004), Y(.013)); c.quadraticCurveTo(X(.030), Y(.018), X(.066), Y(.024)); c.stroke(); }
  }, old);
  return { base: b.base, sole: b.sole, lace: b.lace, lit: !!(b.god || b.glow), map, fin, zones: fin ? zones(map, b.base, second.startsWith('#') ? second : '#000001', true, oldZones) : oldZones };
}
// ---- tattoos: the arm unrolled. x goes around it, 0 on the outside; y from the hand up to the shoulder.
export function tattoo(id: string, skin: string, old?: CanvasTexture) {
  const n = lum(skin), ink = n < .3 ? tintOf(skin, .42) : '#1d2a4a', y = (s: number) => (1 - (s - .06) / .34) * 512, X = (u: number) => ((u % 1) + 1) % 1 * 512;
  return sheet(512, 512, c => {
    c.strokeStyle = c.fillStyle = ink; c.globalAlpha = .86; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 10; const each = (f: () => void) => { for (const dx of [-512, 0, 512]) { c.save(); c.translate(dx, 0); f(); c.restore(); } };
    if (id === 'bracelete') { c.fillRect(0, y(.128), 512, 14); c.fillRect(0, y(.108), 512, 14); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 42.7, y(.122)); c.lineTo(i * 42.7 + 21, y(.112)); c.lineTo(i * 42.7 + 42.7, y(.122)); c.stroke(); } }
    if (id === 'onda') for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 64; i++) c.lineTo(i * 8, y(.215 - k * .022) + Math.sin(i / 64 * TAU * 5 + k) * 11); c.stroke(); }
    if (id === 'raio') each(() => { c.beginPath(); for (const [u, s] of [[.05, .10], [-.10, .165], [-.01, .162], [-.07, .235], [.12, .152], [.03, .155], [.12, .10]]) c.lineTo(u * 512, y(s)); c.fill(); });
    if (id === 'mandala') each(() => { c.lineWidth = 6; for (const r of [70, 48, 22]) { c.beginPath(); c.arc(0, y(.125), r, 0, TAU); c.stroke(); } for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.ellipse(Math.cos(a) * 59, y(.125) + Math.sin(a) * 59, 14, 6, a, 0, TAU); c.fill(); } });
    if (id === 'constelacao') each(() => { c.lineWidth = 4; const p = [[-.12, .10], [.02, .125], [.10, .165], [-.04, .19], [-.13, .235], [.05, .25]].map(([u, s]) => [u * 512, y(s)]); c.beginPath(); p.forEach(([a, b]) => c.lineTo(a, b)); c.stroke(); for (const [a, b] of p) { c.beginPath(); c.arc(a, b, 11, 0, TAU); c.fill(); } });
    if (id === 'serpente') each(() => { c.lineWidth = 26; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(Math.sin(i * .21) * 88, y(.10 + i * .0026)); c.stroke(); c.beginPath(); c.ellipse(0, y(.094), 22, 26, 0, 0, TAU); c.fill(); });
    if (id === 'folhagem') each(() => { c.lineWidth = 8; c.beginPath(); c.moveTo(20, y(.255)); c.quadraticCurveTo(-60, y(.17), 20, y(.09)); c.stroke(); for (let i = 0; i < 9; i++) { const s = .10 + i * .018, k = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(-12 + k * 34, y(s), 32, 12, k * .7, 0, TAU); c.fill(); } });
    if (id === 'eclipse') each(() => { sun(c, 0, y(.13), 42, ink, skin); c.fillRect(-4, y(.175), 8, y(.10) - y(.165)); c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(Math.sin(i * .5) * 40, y(.19 + i * .0018)); c.stroke(); }); void X;
  }, old);
}

// ---- face. Units: 2560 pixels per model unit, origin on the axis at the height of the eyes.
interface Traits { brow: number; tilt: number; open: number; mouth: 'line' | 'grit' | 'smile' | 'sad' | 'o' | 'smirk' | 'shout' | 'wave'; squint?: boolean; raise?: number }
// Nine moods and the blink: ten expressions.
const MOODS: Record<Mood, Traits> = {
  foco: { brow: 0, tilt: .20, open: .86, mouth: 'line' }, esforco: { brow: 5, tilt: .36, open: .66, mouth: 'grit' }, alegria: { brow: -9, tilt: -.06, open: .5, mouth: 'smile', squint: true },
  tristeza: { brow: -6, tilt: -.30, open: .62, mouth: 'sad' }, susto: { brow: -14, tilt: -.05, open: 1.18, mouth: 'o' }, raiva: { brow: 9, tilt: .50, open: .74, mouth: 'shout' },
  deboche: { brow: 1, tilt: .10, open: .60, mouth: 'smirk', raise: -13 }, dor: { brow: 3, tilt: -.34, open: .3, mouth: 'wave', squint: true }, confianca: { brow: -2, tilt: .16, open: .74, mouth: 'smirk' },
};
export function face(look: Look, mood: Mood, blink: boolean, brow: string, old?: CanvasTexture) {
  const iris0 = look.gaze === 13 ? GOLD : KIT.irisTone(look.gaze), m = mood === 'foco' && look.mouth ? { ...MOODS.foco, mouth: REST[look.mouth] ?? 'line' } : MOODS[mood], god = look.gaze === 13;
  const skinDark = tintOf(KIT.tones[look.skin] ?? KIT.tones[0], -.42);
  const browId = WEAR.BROWS[Number(look.brow ?? 0)] ?? '', detail = WEAR.FACES[Number(look.face ?? 0)] ?? '', wide = look.gaze === 2 ? .86 : look.gaze === 8 ? .9 : 1;
  return sheet(512, 614, c => {
    c.translate(256, 614 - (.8835 - .78) * 2560); c.lineCap = 'round'; c.lineJoin = 'round'; warpaint(c, look.body); marks(c, detail, skinDark, brow); if (Number(look.beard) === 1) stubble(c, brow);
    for (const k of [-1, 1]) {
      c.save(); c.translate(k * 80, 0); c.scale(k * 1.16, 1.18); // +x is the outer corner
      const h = 25 * m.open * wide, iris = look.gaze === 6 && k > 0 ? '#65e5ff' : iris0;
      if (blink || m.squint) {
        c.strokeStyle = INKY; c.lineWidth = 9; c.beginPath(); c.moveTo(-34, blink ? 6 : 8); c.quadraticCurveTo(0, blink ? 16 : -20, 37, blink ? 4 : 6); c.stroke();
      } else {
        const eye = new Path2D(`M-34 ${8} Q-20 ${-h * .95} 6 ${-h} Q30 ${-h * .8} 40 ${-6} Q34 ${h * .62} 4 ${h * .70} Q-22 ${h * .72} -34 8Z`);
        c.fillStyle = '#fbfcff'; c.fill(eye); c.save(); c.clip(eye);
        c.fillStyle = '#b9c4dc'; c.fillRect(-50, -h - 6, 100, 13);
        const x = 3 - k * 0; c.fillStyle = INKY; c.beginPath(); c.arc(x, -3, 20, 0, TAU); c.fill(); c.fillStyle = iris; c.beginPath(); c.arc(x, -3, 16, 0, TAU); c.fill();
        { const g2 = c.createLinearGradient(0, -19, 0, 13), i0 = iris.startsWith('#') ? iris : GOLD; g2.addColorStop(0, tintOf(i0, -.58)); g2.addColorStop(.5, i0); g2.addColorStop(1, tintOf(i0, .45)); c.fillStyle = g2; c.beginPath(); c.arc(x, -3, 16, 0, TAU); c.fill(); }
        c.fillStyle = INKY; c.beginPath(); c.arc(x, -3, god ? 5 : 8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - k * 6, -11, 6.2, 0, TAU); c.fill(); c.globalAlpha = .75; c.beginPath(); c.arc(x + k * 6, 6, 3.2, 0, TAU); c.fill(); c.globalAlpha = 1; c.restore();
        c.strokeStyle = INKY; c.lineWidth = 9.5; c.beginPath(); c.moveTo(-36, 5); c.quadraticCurveTo(-20, -h * .98, 6, -h - 1); c.quadraticCurveTo(31, -h * .84, 43, -8); c.stroke();
        c.lineWidth = 3.4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(-14, h * .80); c.quadraticCurveTo(10, h * .84, 32, h * .42); c.stroke();
      }
      // Brow: one heavy tapered stroke.
      c.translate(0, -42 + m.brow + (k > 0 ? m.raise ?? 0 : 0)); c.rotate(m.tilt * -.8); c.fillStyle = brow; browShape(c, browId, k);
      c.restore();
    }
    // Nose shadow and mouth.
    c.strokeStyle = skinDark; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-15, 60); c.quadraticCurveTo(0, 68, 15, 60); c.stroke();
    const y = 113; c.save(); c.translate(0, y); c.scale(1.3, 1.22); c.translate(0, -y); c.strokeStyle = INKY; c.lineWidth = 6.5; if (mood === 'foco' && look.mouth) c.scale(.94, .94);
    if (m.mouth === 'line') { c.beginPath(); c.moveTo(-34, y + 2); c.quadraticCurveTo(0, y - 3, 34, y - 3); c.stroke(); c.lineWidth = 4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(-14, y + 17); c.quadraticCurveTo(0, y + 20, 14, y + 17); c.stroke(); }
    if (m.mouth === 'sad') { c.beginPath(); c.moveTo(-30, y + 11); c.quadraticCurveTo(0, y - 12, 30, y + 11); c.stroke(); }
    if (m.mouth === 'grit') { const p = new Path2D(`M-38 ${y - 8} Q0 ${y - 15} 40 ${y - 12} Q42 ${y + 10} 26 ${y + 14} Q0 ${y + 17} -26 ${y + 13} Q-42 ${y + 8} -38 ${y - 8}Z`); c.fillStyle = '#fbfcff'; c.fill(p); c.lineWidth = 3; for (const x of [-20, -5, 10, 25]) { c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y + 14); c.stroke(); } c.beginPath(); c.moveTo(-36, y + 1); c.lineTo(38, y + 0); c.stroke(); c.lineWidth = 6.5; c.stroke(p); }
    if (m.mouth === 'smile') { const p = new Path2D(`M-46 ${y - 14} Q0 ${y - 4} 46 ${y - 14} Q38 ${y + 34} 0 ${y + 36} Q-38 ${y + 34} -46 ${y - 14}Z`); c.fillStyle = '#5b1526'; c.fill(p); c.save(); c.clip(p); c.fillStyle = '#fbfcff'; c.fillRect(-60, y - 20, 120, 19); if (look.mouth === 12) { c.fillStyle = GOLD; c.fillRect(8, y - 20, 13, 19); } if (look.mouth === 11) { c.beginPath(); for (const q of [-22, 22]) { c.moveTo(q - 7, y - 2); c.lineTo(q, y + 13); c.lineTo(q + 7, y - 2); } c.fill(); } c.fillStyle = '#e0647a'; c.beginPath(); c.ellipse(0, y + 36, 26, 15, 0, 0, TAU); c.fill(); c.restore(); c.stroke(p); }
    if (m.mouth === 'smirk') { c.beginPath(); c.moveTo(-28, y + 3); c.quadraticCurveTo(8, y + 9, 38, y - 11); c.stroke(); c.lineWidth = 4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(42, y - 18); c.quadraticCurveTo(49, y - 10, 45, y - 3); c.stroke(); }
    if (m.mouth === 'wave') { c.beginPath(); c.moveTo(-32, y + 6); c.quadraticCurveTo(-18, y - 8, -4, y + 3); c.quadraticCurveTo(12, y + 12, 32, y - 4); c.stroke(); }
    if (m.mouth === 'shout') { const p = new Path2D(`M-36 ${y - 12} Q0 ${y - 20} 36 ${y - 12} Q34 ${y + 26} 0 ${y + 27} Q-34 ${y + 26} -36 ${y - 12}Z`); c.fillStyle = '#5b1526'; c.fill(p); c.save(); c.clip(p); c.fillStyle = '#fbfcff'; c.fillRect(-60, y - 22, 120, 15); c.fillRect(-60, y + 17, 120, 14); c.restore(); c.stroke(p); }
    if (m.mouth === 'o') { c.fillStyle = '#5b1526'; c.beginPath(); c.ellipse(0, y + 4, 15, 19, 0, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }, old);
}
const INKY = '#10131f';
const REST: Traits['mouth'][] = ['line', 'smile', 'smirk', 'o', 'line', 'grit', 'line', 'smile', 'smirk', 'wave', 'shout', 'smile', 'smile'];
function browShape(c: C, id: string, k: number) {
  c.save(); if (id === 'grossa') c.scale(1.04, 1.55); if (id === 'fina') c.scale(1, .52); if (id === 'arqueada') c.rotate(-.16);
  c.beginPath(); if (id === 'reta') { c.moveTo(-44, -2); c.lineTo(48, -4); c.lineTo(50, 8); c.lineTo(-42, 14); } else if (id === 'raio') { c.moveTo(-44, 10); c.lineTo(2, -12); c.lineTo(-2, 0); c.lineTo(50, -12); c.lineTo(6, 14); c.lineTo(9, 4); c.lineTo(-40, 22); } else { c.moveTo(-43, 9); c.quadraticCurveTo(-6, -13, 45, -7); c.quadraticCurveTo(52, -4, 50, 0); c.quadraticCurveTo(0, 0, -40, 22); c.quadraticCurveTo(-48, 17, -43, 9); } c.fill();
  if (id === 'falhada' && k > 0) { c.globalCompositeOperation = 'destination-out'; c.fillRect(12, -30, 8, 60); } c.restore();
}
// Face paint keeps the three colours of its number.
function warpaint(c: C, n: number) {
  if (!n) return; const [a, b, d] = KIT.palette[n] ?? KIT.palette[0]; c.save(); c.lineWidth = 11;
  if (n >= 11) { const p = new Path2D(['M-34 -18L44 0L-28 20L-10 0Z', 'M-38 20L-16 -18L24 -10L38 -32L30 6L-6 0Z', 'M-42 4L-10 -20L8 0L38 -18L14 24Z'][n - 11]); for (const k of [-1, 1]) { c.save(); c.translate(k * 104, 72); c.scale(k, 1); c.fillStyle = n === 13 ? GOLD : b; c.fill(p); c.restore(); } }
  else if (n === 8) for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(k * 104 - 27 + (i % 3) * 18, 44 + Math.floor(i / 3) * 18, 18, 18); }
  else if (n === 9) { c.fillStyle = a; c.fillRect(-256, -22, 512, 44); c.fillStyle = b; c.fillRect(-256, 22, 512, 8); }
  else for (const k of [-1, 1]) [a, b, d].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.moveTo(k * 78, 52 + i * 15); c.lineTo(k * 132, 46 + i * 15); c.stroke(); });
  c.restore();
}
function marks(c: C, id: string, dark: string, brow: string) {
  c.save(); if (id === 'sardas') { c.fillStyle = dark; c.globalAlpha = .55; for (const k of [-1, 1]) for (const [x, y] of [[46, 52], [62, 60], [78, 50], [94, 62], [70, 72], [52, 68], [106, 52]]) { c.beginPath(); c.arc(k * x, y, 4.2, 0, TAU); c.fill(); } }
  if (id === 'pinta') { c.fillStyle = dark; c.beginPath(); c.arc(64, 98, 6.5, 0, TAU); c.fill(); }
  if (id === 'cicatriz') { c.strokeStyle = '#ffffff'; c.globalAlpha = .62; c.lineWidth = 6; c.beginPath(); c.moveTo(-122, -52); c.lineTo(-96, 64); c.stroke(); c.lineWidth = 4; for (const y of [30, 46]) { c.beginPath(); c.moveTo(-114, y); c.lineTo(-92, y - 5); c.stroke(); } }
  if (id === 'curativo') { c.translate(4, 34); c.rotate(-.08); c.fillStyle = '#f0d2a4'; c.beginPath(); c.roundRect(-46, -12, 92, 24, 11); c.fill(); c.fillStyle = '#d9b27c'; c.fillRect(-14, -12, 28, 24); }
  if (id === 'rubor') { c.fillStyle = '#ff5a6e'; c.globalAlpha = .34; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 92, 66, 32, 18, 0, 0, TAU); c.fill(); } }
  if (id === 'covinhas') { c.strokeStyle = dark; c.lineWidth = 5; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 78, 108, 12, k > 0 ? -1 : Math.PI - 1, k > 0 ? 1 : Math.PI + 1); c.stroke(); } }
  if (id === 'pintura') { c.fillStyle = '#ff5a36'; c.globalAlpha = .92; c.beginPath(); c.moveTo(-256, 56); c.lineTo(256, 40); c.lineTo(256, 200); c.lineTo(-256, 200); c.fill(); c.strokeStyle = '#2b3a67'; c.lineWidth = 10; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 52, 52); c.lineTo(i * 52, 80 + (i & 1) * 34); c.stroke(); } } void brow;
  c.restore();
}
function stubble(c: C, brow: string) { const r = rnd(99); c.save(); c.fillStyle = brow; c.globalAlpha = .38; for (let i = 0; i < 520; i++) { const x = (r() - .5) * 330, y = 70 + r() * 140, e = Math.abs(x) / 165; if (y < 88 + (1 - e) * 26 && Math.abs(x) > 44 || Math.hypot(x / 1.5, y - 113) < 24) continue; c.fillRect(x, y, 3.6, 3.6); } c.restore(); }
// ---- the ball: white is the panel, red the patch, green the seam (see BallView).
