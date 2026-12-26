// Cloth, boots and faces drawn from data. A new shirt is one entry in SHIRTS or one palette row: no new model.
import { CanvasTexture, SRGBColorSpace } from 'three/webgpu';
import type { Mood } from './clips.ts';
import * as KIT from '../data/kit.ts';
import type { Look } from '../data/kit.ts';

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
interface Shirt { pattern?: 'stripes' | 'checks' | 'sash' | 'yoke' | 'god'; crest?: boolean }
const SHIRTS: Record<number, Shirt> = { 1: { pattern: 'yoke' }, 3: { pattern: 'stripes' }, 5: { pattern: 'sash' }, 8: { pattern: 'checks' }, 14: { pattern: 'god' } };
const squash = (c: C, x: number, y: number, f: () => void) => { c.save(); c.translate(x, y); c.scale(SQ, 1); f(); c.restore(); };
function shirtBase(c: C, clothes: number, [main, trim]: string[], number: string) {
  const kind = SHIRTS[clothes]?.pattern;
  c.fillStyle = main; c.fillRect(0, 0, S, S);
  if (kind === 'stripes') { c.fillStyle = trim; for (let i = 0; i < 16; i += 2) c.fillRect(i * 64 + 32, torso(.80), 64, S); }
  if (kind === 'checks') { c.fillStyle = trim; for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) c.fillRect(i * 51.2, 306 + j * 62, 51.2, 62); }
  if (kind === 'sash') { c.fillStyle = trim; c.beginPath(); c.moveTo(FRONT - 250, torso(.76)); c.lineTo(FRONT - 130, torso(.78)); c.lineTo(FRONT + 250, torso(.45)); c.lineTo(FRONT + 130, torso(.43)); c.fill(); }
  // Side panels, a shade darker, with a piping line.
  if (kind !== 'god') for (const x of [S * .25, S * .75]) {
    c.fillStyle = tintOf(main, -.12); c.beginPath(); c.moveTo(x - 20, torso(.70)); c.quadraticCurveTo(x - 8, torso(.6), x - 40, torso(.42)); c.lineTo(x + 40, torso(.42)); c.quadraticCurveTo(x + 8, torso(.6), x + 20, torso(.70)); c.fill();
    c.strokeStyle = trim; c.lineWidth = 7; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + 20 * k, torso(.70)); c.quadraticCurveTo(x + 8 * k, torso(.6), x + 40 * k, torso(.42)); c.stroke(); }
  }
  if (kind === 'yoke') { c.strokeStyle = trim; c.lineWidth = 9; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(FRONT + k * 70, torso(.742)); c.quadraticCurveTo(FRONT + k * 150, torso(.700), FRONT + k * 236, torso(.640)); c.stroke(); } }
  // Cuffs and hem.
  c.fillStyle = trim; c.fillRect(0, sleeveY(1), S, sleeveY(.86) - sleeveY(1)); if (kind !== 'god') { c.fillStyle = tintOf(main, -.16); c.fillRect(0, torso(.4475), S, 5); }
  if (kind === 'god') return;
  const text = (x: number, y: number, size: number) => squash(c, x, y, () => {
    c.font = `800 ${size}px "Barlow Condensed", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = size * .13; c.strokeStyle = trim === '#ffffff' ? '#0c142e' : trim; c.strokeText(number, 0, 0); c.fillStyle = main === '#ffffff' || parseInt(main.slice(1, 3), 16) > 225 && parseInt(main.slice(3, 5), 16) > 200 ? '#0c142e' : '#ffffff'; c.fillText(number, 0, 0);
  });
  text(FRONT, torso(.615), 150);
  for (const x of [0, S]) text(x, torso(.625), 300);
  squash(c, FRONT + 112, torso(.700), () => { c.fillStyle = trim; c.beginPath(); c.moveTo(-19, -20); c.quadraticCurveTo(0, -30, 19, -20); c.lineTo(17, 8); c.quadraticCurveTo(12, 24, 0, 31); c.quadraticCurveTo(-12, 24, -17, 8); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); });
}
function godLines(c: C, col: string, w: number) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const mid of [FRONT, 0, S]) for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(mid + k * 210, torso(.722)); c.lineTo(mid + k * 176, torso(.655)); c.lineTo(mid + k * 150, torso(.585)); c.lineTo(mid + k * 178, torso(.452)); c.stroke();
  }
  for (const x of [128, 640, 1024 - 512 - 128 + 0]) if (x !== 384) { c.beginPath(); c.arc(x, sleeveY(.42), 1, 0, TAU); c.stroke(); }
}
export function shirt(look: Look, old?: { map: CanvasTexture; glow: CanvasTexture }) {
  const [main, trim] = KIT.palette[look.clothes] ?? KIT.palette[0], god = SHIRTS[look.clothes]?.pattern === 'god';
  const map = sheet(S, S, c => {
    shirtBase(c, look.clothes, god ? ['#141826', GOLD] : [main, trim], '10');
    if (!god) return;
    // Obsidian: panels, gold yoke and hem, the eclipse on the chest and a small one on each sleeve.
    for (const mid of [FRONT, 0, S]) { c.fillStyle = '#0d101b'; c.beginPath(); c.moveTo(mid - 210, torso(.722)); c.lineTo(mid - 150, torso(.585)); c.lineTo(mid - 178, torso(.43)); c.lineTo(mid + 178, torso(.43)); c.lineTo(mid + 150, torso(.585)); c.lineTo(mid + 210, torso(.722)); c.fill(); }
    c.fillStyle = GOLD; c.fillRect(0, torso(.4565), S, 26);
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(FRONT + k * 66, torso(.748)); c.lineTo(FRONT + k * 246, torso(.668)); c.lineTo(FRONT + k * 246, torso(.654)); c.lineTo(FRONT + k * 78, torso(.728)); c.fill(); }
    squash(c, FRONT, torso(.655), () => sun(c, 0, 0, 46, GOLD, '#05060b'));
    for (const x of [512, 0, 1024]) squash(c, x, sleeveY(.45), () => sun(c, 0, 0, 21, GOLD, '#05060b'));
    squash(c, 0, torso(.66), () => sun(c, 0, 0, 58, GOLD, '#05060b')); squash(c, S, torso(.66), () => sun(c, 0, 0, 58, GOLD, '#05060b'));
    godLines(c, HALO, 11);
  }, old?.map);
  const glow = sheet(S, S, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S); if (!god) return;
    godLines(c, '#1c8f80', 9); squash(c, FRONT, torso(.655), () => sun(c, 0, 0, 46, '#7a5a1c', '#000'));
  }, old?.glow);
  return { map, glow, main: god ? '#141826' : main, trim: god ? GOLD : trim };
}

// ---- shorts: seam at the back, sides at a quarter and three quarters.
export function shorts(look: Look, old?: { map: CanvasTexture; glow: CanvasTexture }) {
  const [main, , deep] = KIT.palette[look.clothes] ?? KIT.palette[0], [cloth, seam] = KIT.shortsTone(look.shorts, main, deep), god = look.shorts === 13, y = (h: number) => (1 - (h - .31) / .25) * 512;
  const base = god ? '#121622' : cloth;
  const map = sheet(512, 512, c => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    for (const x of [128, 384]) { c.fillStyle = god ? '#0a0d16' : seam; if (god) c.fillRect(x - 26, 0, 52, 512); else { c.fillRect(x - 13, 0, 9, 512); c.fillRect(x + 4, 0, 9, 512); } }
    c.fillStyle = god ? GOLD : tintOf(base, -.2); c.fillRect(0, y(god ? .347 : .3445), 512, god ? 22 : 5);
    c.strokeStyle = tintOf(base, -.28); c.lineWidth = 5; c.beginPath(); c.moveTo(256, 0); c.lineTo(256, y(.42)); c.stroke();
    if (god) { sun(c, 318, y(.385), 15, GOLD, '#05060b'); c.fillStyle = HALO; for (const x of [128, 384]) { c.fillRect(x - 27, 0, 5, y(.349)); c.fillRect(x + 22, 0, 5, y(.349)); } }
  }, old?.map);
  const glow = sheet(512, 512, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); if (god) { c.fillStyle = '#1c8f80'; for (const x of [128, 384]) { c.fillRect(x - 27, 0, 5, y(.349)); c.fillRect(x + 22, 0, 5, y(.349)); } } }, old?.glow);
  return { map, glow, base };
}
export function sock(look: Look, old?: CanvasTexture) {
  const [, trim] = KIT.palette[look.clothes] ?? KIT.palette[0], god = look.clothes === 14, base = god ? '#121622' : '#f4f6fb', y = (h: number) => (1 - (h - .05) / .17) * 256;
  return { base, map: sheet(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256); const bar = (h: number, t: number, col: string) => { c.fillStyle = col; c.fillRect(0, y(h), 256, t); };
    if (god) { bar(.2125, 11, GOLD); bar(.200, 9, HALO); bar(.1895, 6, GOLD); } else { bar(.206, 22, trim); bar(.186, 7, trim); }
    c.strokeStyle = god ? '#1d2434' : '#d7dde9'; c.lineWidth = 3; for (let x = 8; x < 256; x += 16) { c.beginPath(); c.moveTo(x, y(.180)); c.lineTo(x, y(.075)); c.stroke(); }
  }, old) };
}
export function boot(look: Look, old?: CanvasTexture) {
  const n = look.shoes, god = n === 15, dark = n >= 11, accent = KIT.boots[n] ?? KIT.boots[0], base = god ? '#141826' : dark ? '#171a34' : accent;
  const X = (z: number) => (z + .06) / .18 * 512, Y = (h: number) => (1 - h / .09) * 256, second = god ? GOLD : dark ? accent : tintOf(accent, -.34);
  return { base, sole: god ? GOLD : dark ? accent : '#e6ecf6', lace: god ? HALO : dark ? accent : '#ffffff', map: sheet(512, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 256);
    // Heel cup, toe cap and one flame along the side. No shape of a real brand.
    c.fillStyle = second; c.beginPath(); c.moveTo(X(-.06), Y(.05)); c.quadraticCurveTo(X(-.03), Y(.048), X(-.022), Y(0)); c.lineTo(X(-.06), Y(0)); c.fill();
    c.beginPath(); c.moveTo(X(-.004), Y(.020)); c.quadraticCurveTo(X(.030), Y(.026), X(.072), Y(.041)); c.quadraticCurveTo(X(.045), Y(.022), X(.030), Y(.012)); c.fill();
    c.fillStyle = god ? '#0a0d16' : tintOf(base, -.16); c.beginPath(); c.moveTo(X(.086), Y(.06)); c.quadraticCurveTo(X(.078), Y(.02), X(.090), Y(0)); c.lineTo(X(.12), Y(0)); c.lineTo(X(.12), Y(.06)); c.fill();
    if (god) { c.strokeStyle = HALO; c.lineWidth = 5; c.beginPath(); c.moveTo(X(-.004), Y(.013)); c.quadraticCurveTo(X(.030), Y(.018), X(.066), Y(.024)); c.stroke(); }
  }, old) };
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
  const iris = look.gaze === 13 ? GOLD : KIT.irisTone(look.gaze), m = MOODS[mood], god = look.gaze === 13;
  const skinDark = tintOf(KIT.tones[look.skin] ?? KIT.tones[0], -.42);
  return sheet(512, 614, c => {
    c.translate(256, 614 - (.8835 - .78) * 2560); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const k of [-1, 1]) {
      c.save(); c.translate(k * 80, 0); c.scale(k * 1.16, 1.18); // +x is the outer corner
      const h = 25 * m.open;
      if (blink || m.squint) {
        c.strokeStyle = INKY; c.lineWidth = 9; c.beginPath(); c.moveTo(-34, blink ? 6 : 8); c.quadraticCurveTo(0, blink ? 16 : -20, 37, blink ? 4 : 6); c.stroke();
      } else {
        const eye = new Path2D(`M-34 ${8} Q-20 ${-h * .95} 6 ${-h} Q30 ${-h * .8} 40 ${-6} Q34 ${h * .62} 4 ${h * .70} Q-22 ${h * .72} -34 8Z`);
        c.fillStyle = '#fbfcff'; c.fill(eye); c.save(); c.clip(eye);
        c.fillStyle = '#b9c4dc'; c.fillRect(-50, -h - 6, 100, 13);
        const x = 3 - k * 0; c.fillStyle = INKY; c.beginPath(); c.arc(x, -3, 20, 0, TAU); c.fill(); c.fillStyle = iris; c.beginPath(); c.arc(x, -3, 16, 0, TAU); c.fill();
        c.fillStyle = tintOf(iris.startsWith('#') ? iris : GOLD, -.45); c.beginPath(); c.arc(x, -9, 16, Math.PI, 0); c.fill();
        c.fillStyle = INKY; c.beginPath(); c.arc(x, -3, god ? 5 : 8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - k * 6, -11, 5.4, 0, TAU); c.fill(); c.restore();
        c.strokeStyle = INKY; c.lineWidth = 9.5; c.beginPath(); c.moveTo(-36, 5); c.quadraticCurveTo(-20, -h * .98, 6, -h - 1); c.quadraticCurveTo(31, -h * .84, 43, -8); c.stroke();
        c.lineWidth = 3.4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(-14, h * .80); c.quadraticCurveTo(10, h * .84, 32, h * .42); c.stroke();
      }
      // Brow: one heavy tapered stroke.
      c.translate(0, -42 + m.brow + (k > 0 ? m.raise ?? 0 : 0)); c.rotate(m.tilt * -.8); c.fillStyle = brow; c.beginPath(); c.moveTo(-43, 9); c.quadraticCurveTo(-6, -13, 45, -7); c.quadraticCurveTo(52, -4, 50, 0); c.quadraticCurveTo(0, 0, -40, 22); c.quadraticCurveTo(-48, 17, -43, 9); c.fill();
      c.restore();
    }
    // Nose shadow and mouth.
    c.strokeStyle = skinDark; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-15, 60); c.quadraticCurveTo(0, 68, 15, 60); c.stroke();
    const y = 113; c.save(); c.translate(0, y); c.scale(1.3, 1.22); c.translate(0, -y); c.strokeStyle = INKY; c.lineWidth = 6.5;
    if (m.mouth === 'line') { c.beginPath(); c.moveTo(-34, y + 2); c.quadraticCurveTo(0, y - 3, 34, y - 3); c.stroke(); c.lineWidth = 4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(-14, y + 17); c.quadraticCurveTo(0, y + 20, 14, y + 17); c.stroke(); }
    if (m.mouth === 'sad') { c.beginPath(); c.moveTo(-30, y + 11); c.quadraticCurveTo(0, y - 12, 30, y + 11); c.stroke(); }
    if (m.mouth === 'grit') { const p = new Path2D(`M-38 ${y - 8} Q0 ${y - 15} 40 ${y - 12} Q42 ${y + 10} 26 ${y + 14} Q0 ${y + 17} -26 ${y + 13} Q-42 ${y + 8} -38 ${y - 8}Z`); c.fillStyle = '#fbfcff'; c.fill(p); c.lineWidth = 3; for (const x of [-20, -5, 10, 25]) { c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x, y + 14); c.stroke(); } c.beginPath(); c.moveTo(-36, y + 1); c.lineTo(38, y + 0); c.stroke(); c.lineWidth = 6.5; c.stroke(p); }
    if (m.mouth === 'smile') { const p = new Path2D(`M-46 ${y - 14} Q0 ${y - 4} 46 ${y - 14} Q38 ${y + 34} 0 ${y + 36} Q-38 ${y + 34} -46 ${y - 14}Z`); c.fillStyle = '#5b1526'; c.fill(p); c.save(); c.clip(p); c.fillStyle = '#fbfcff'; c.fillRect(-60, y - 20, 120, 19); c.fillStyle = '#e0647a'; c.beginPath(); c.ellipse(0, y + 36, 26, 15, 0, 0, TAU); c.fill(); c.restore(); c.stroke(p); }
    if (m.mouth === 'smirk') { c.beginPath(); c.moveTo(-28, y + 3); c.quadraticCurveTo(8, y + 9, 38, y - 11); c.stroke(); c.lineWidth = 4; c.strokeStyle = skinDark; c.beginPath(); c.moveTo(42, y - 18); c.quadraticCurveTo(49, y - 10, 45, y - 3); c.stroke(); }
    if (m.mouth === 'wave') { c.beginPath(); c.moveTo(-32, y + 6); c.quadraticCurveTo(-18, y - 8, -4, y + 3); c.quadraticCurveTo(12, y + 12, 32, y - 4); c.stroke(); }
    if (m.mouth === 'shout') { const p = new Path2D(`M-36 ${y - 12} Q0 ${y - 20} 36 ${y - 12} Q34 ${y + 26} 0 ${y + 27} Q-34 ${y + 26} -36 ${y - 12}Z`); c.fillStyle = '#5b1526'; c.fill(p); c.save(); c.clip(p); c.fillStyle = '#fbfcff'; c.fillRect(-60, y - 22, 120, 15); c.fillRect(-60, y + 17, 120, 14); c.restore(); c.stroke(p); }
    if (m.mouth === 'o') { c.fillStyle = '#5b1526'; c.beginPath(); c.ellipse(0, y + 4, 15, 19, 0, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }, old);
}
const INKY = '#10131f';
