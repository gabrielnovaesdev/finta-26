// The page side of miniaturas.ts: how each kind of piece is seen in its picture.
import { CATEGORIES, catOf, entryOf, goalOf, partyOf, trailOf } from '../src/data/wardrobe.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { ALL_RIVALS } from '../src/data/rivals.ts';
import type { Look } from '../src/data/kit.ts';
import type { Shot } from '../src/render/stage.ts';
import { arrived } from '../src/render/arena.ts';
const { stage } = (window as any).Finta, BASE = { skin: 0, gaze: 0, shorts: 0, body: 0, hair: 2, hairColor: '#6b3f22', eyes: 0, mouth: 2, clothes: 1, shoes: 1, hat: 0, name: '', num: 10 } as unknown as Look;
type View = Partial<Shot> & { turn?: number; only?: RegExp; look?: Record<string, unknown>; act?: string; at?: number };
const HEAD = 'rosto|olho|cilios|dentes', FACE: View = { cx: .012, cy: 1.0, height: .205, turn: -.62, only: new RegExp(`^(${HEAD}|cabelo|barba)`) }, NEAR: View = { ...FACE, only: new RegExp(`^(${HEAD})`) };
const SEEN: Record<string, View> = {
  build: { cy: .70, height: 1.55, turn: -.35 }, skin: FACE, tattoo: { cy: .66, height: .80, turn: -.15, only: /^bracoR/ }, body: FACE, face: FACE, gaze: { ...NEAR, height: .115, cy: .992 }, brow: { ...NEAR, height: .125, cy: 1.004 }, mouth: { ...NEAR, height: .115, cy: .936 }, beard: { ...FACE, height: .20, cy: .975, only: new RegExp(`^(${HEAD}|barba)`), look: { hairColor: '#3b2418' } },
  hair: { cy: 1.025, height: .285, turn: -.5, only: new RegExp(`^(${HEAD}|cabelo)`), look: { hairColor: '#b5742e' } }, hat: { cy: 1.17, height: .60, turn: -.5, look: { hair: 0 } }, eyes: { cy: 1.0, height: .18, turn: -.72, only: new RegExp(`^(oculos|lente|${HEAD})`) },
  clothes: { cy: .755, height: .80, turn: -.42, act: 'manequim', only: /^(camisa|gola)/ }, shorts: { cy: .50, height: .50, turn: -.42, act: 'manequim', only: /^short/ }, socks: { cy: .20, height: .44, turn: -.6, act: 'manequim', only: /^meia/ }, shoes: { cy: .10, height: .50, turn: -.42, only: /^(chuteira|sola|cadarco)R/ },
  gear: { cy: .66, height: .80, turn: .5, only: /^(?!.*R$)(?!rosto|olho|cilios|dentes|coxa|camisa|gola|short|meia|chuteira|sola|cadarco|cabelo|ombros)/ }, back: { cy: .86, height: 1.10, turn: 2.6, only: /^costas/ }, party: { cy: .74, height: 1.6, turn: -.2 }, entry: { cy: .74, height: 1.6, turn: -.2 },
};
const canvas = (w: number, h: number) => { const e = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [e, e.getContext('2d')!] as const; };
const nap = (t: number) => new Promise(r => setTimeout(r, t));
async function snap(shot: Shot, w: number, h: number, only?: RegExp) {
  await stage.ready(shot.acts.map(a => a.look)); await stage.photo(shot, w, h); await nap(10);
  const a = stage.cast[shot.acts[0]?.side ?? 'player']; if (only) for (const n of Object.keys(a.pieces)) if (!only.test(n)) a.pieces[n].visible = false; await stage.photo(shot, w, h); await nap(6); return stage.photo(shot, w, h) as Promise<HTMLCanvasElement>;
}
// The piece touches the edges of its cell, whatever its size: the picture is trimmed and centred.
function trim(img: HTMLCanvasElement, c: CanvasRenderingContext2D, x: number, y: number, size: number, tight: boolean) {
  const w = img.width; let [x0, y0, x1, y1] = [0, 0, w, w];
  if (tight) { const d = img.getContext('2d')!.getImageData(0, 0, w, w).data; [x0, y0, x1, y1] = [w, w, 0, 0]; for (let j = 0; j < w; j += 2) for (let i = 0; i < w; i += 2) if (d[(j * w + i) * 4 + 3] > 90) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } if (x1 <= x0) return; }
  const s = Math.max(x1 - x0, y1 - y0) * (tight ? 1.10 : 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; c.imageSmoothingQuality = 'high'; c.drawImage(img, mx - s / 2, my - s / 2, s, s, x, y, size, size);
}
const TIGHT = ['clothes', 'shorts', 'socks', 'shoes', 'back', 'hat', 'party', 'entry', 'build', 'gear', 'tattoo'];
export async function sheet(id: string, cell: number, cols: number): Promise<string> {
  if (id === 'arenas') { const [e, c] = canvas(320 * 4, 180 * Math.ceil(ARENAS.length / 4)); for (const [i, a] of ARENAS.entries()) { stage.place(a); await nap(60); await arrived(); const shot: Shot = { arena: true, cx: 0, cy: 2.0, height: 5.0, acts: [] }; await stage.photo(shot, 960, 540); await nap(20); c.drawImage(await stage.photo(shot, 960, 540), i % 4 * 320, Math.floor(i / 4) * 180, 320, 180); } return e.toDataURL('image/webp', .8); }
  const rival = id === 'rivais', list = rival ? ALL_RIVALS.map((r, i) => ({ n: i, r })) : catOf(id).items.map(i => ({ n: i.n, r: null })), rows = Math.ceil(list.length / cols), [e, c] = canvas(cell * cols, cell * rows);
  for (const [i, { n, r }] of list.entries()) {
    const x = i % cols * cell, y = Math.floor(i / cols) * cell;
    if (id === 'trail') { const [a, b] = trailOf(n)!; c.save(); c.translate(x, y); c.scale(cell / 128, cell / 128); for (const [w, k, al] of [[34, b, .55], [22, a, .9], [8, '#ffffff', .8]] as const) { const g = c.createLinearGradient(8, 0, 104, 0); g.addColorStop(0, k + '00'); g.addColorStop(1, k); c.globalAlpha = al; c.fillStyle = g; c.beginPath(); c.moveTo(6, 112); c.bezierCurveTo(30, 40, 70, 30, 98, 40 - w / 2 + 12); c.lineTo(98, 40 + w / 2 + 12); c.bezierCurveTo(74, 48 + w / 2, 44, 66 + w / 3, 6, 112); c.fill(); } c.restore(); const ball = await snap({ cut: true, cx: 0, cy: 1, height: .7, acts: [], ball: { n: 0, x: 0, y: 1, r: .27 } }, 256, 256); c.drawImage(ball, x + cell * .52, y + cell * .12, cell * .46, cell * .46); continue; }
    if (id === 'goalfx') { const f = goalOf(n)!; c.save(); c.translate(x + cell / 2, y + cell / 2); c.scale(cell / 128, cell / 128); for (let k = 0; k < 34; k++) { const a = k * 2.399, d = 10 + Math.sqrt(k) * 8.4; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a * 1.7); c.fillStyle = c.strokeStyle = f.c[k % f.c.length]; c.lineWidth = 2.4; const s = 4 + (k % 4) * 1.7; if (f.shape === 'papel') c.fillRect(-s, -s * .6, s * 2, s * 1.2); else if (f.shape === 'brasa') { c.shadowColor = c.fillStyle as string; c.shadowBlur = 8; c.beginPath(); c.arc(0, 0, s * .7, 0, 7); c.fill(); } else if (f.shape === 'floco') { c.beginPath(); for (let j = 0; j < 3; j++) { c.rotate(Math.PI / 3); c.moveTo(-s, 0); c.lineTo(s, 0); } c.stroke(); } else { c.beginPath(); for (let j = 0; j < 10; j++) c.lineTo(Math.cos(j * .628) * (j % 2 ? s * .5 : s * 1.2), Math.sin(j * .628) * (j % 2 ? s * .5 : s * 1.2)); c.fill(); } c.restore(); } c.restore(); continue; }
    if (id === 'ball') { trim(await snap({ cut: true, cx: 0, cy: 1, height: .7, acts: [], ball: { n, x: 0, y: 1, r: .29 } }, 320, 320), c, x, y, cell, false); continue; }
    if (rival) { trim(await snap({ cut: true, cx: -.01, cy: 1.06, height: .66, acts: [{ side: 'bot', look: { ...r!.look, num: 0 } as unknown as Look, x: 0, turn: .55 }] }, 512, 512), c, x, y, cell, true); continue; }
    const v = SEEN[id], look = { ...BASE, ...v.look, [id]: n } as unknown as Look, pose = id === 'party' ? 'festa_' + partyOf(look) : id === 'entry' ? entryOf(look) : v.act;
    const shot: Shot = { cut: true, cx: v.cx ?? 0, cy: v.cy!, height: v.height!, acts: [{ side: 'player', look, x: 0, yaw: 0, turn: v.turn, act: pose, at: pose ? ({ festa_mortal: .34, festa_reverencia: 1 } as Record<string, number>)[pose] ?? .9 : undefined }] }; if (id === 'party') for (let k = 0; k < 14; k++) await snap(shot, 64, 64); // the feet need a few steps to leave the pose before
    trim(await snap(shot, 384, 384, id === 'hat' ? new RegExp('^(?!rosto|olho|cilios|dentes|braco|coxa|camisa|gola|short|meia|chuteira|sola|cadarco|cabelo)') : v.only), c, x, y, cell, TIGHT.includes(id));
  }
  return e.toDataURL('image/webp', .84);
}
void CATEGORIES;
