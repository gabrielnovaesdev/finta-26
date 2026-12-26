// Every animation as key poses. Sides are "near" (owns the kick, faces the camera) and "far", so one clip serves both directions.
// Angles in degrees, lengths in model units (1 = sole to skull). Pure data and maths: no scene, no clock.
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Channels of a body. Arms: swing (0 down, 90 forward, 180 up), flex, out (90 sideways), cross (forearm inwards).
// Feet: fwd, up, toe (positive points down), out. dive turns the whole body over its hips.
const ONE = ['drop', 'fwd', 'lean', 'hip', 'chest', 'roll', 'head', 'turn', 'tilt', 'spread', 'dive', 'lift', 'spin'] as const, FOUR = ['an', 'af', 'fn', 'ff'] as const;
export type Part = Partial<Record<typeof ONE[number], number>> & Partial<Record<typeof FOUR[number], number[]>>;
export const I = { drop: 0, fwd: 1, lean: 2, hip: 3, chest: 4, roll: 5, head: 6, turn: 7, tilt: 8, spread: 9, dive: 10, lift: 11, spin: 12, an: 13, af: 17, fn: 21, ff: 25 }, SIZE = 29;
export type Body = Float64Array<ArrayBuffer>;
export const STANCE = new Float64Array(SIZE);
export function put(b: Body, p: Part): Body { for (const k of ONE) if (p[k] !== undefined) b[I[k]] = p[k]!; for (const k of FOUR) p[k]?.forEach((v, i) => { b[I[k] + i] = v; }); return b; }
put(STANCE, { drop: .030, lean: 9, hip: -6, chest: 8, head: -6, spread: .020, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], fn: [-.052, 0, 0, 0], ff: [.060, 0, 0, 0] });
export const legs = [I.drop, I.fwd, I.hip, I.spread, I.dive, I.lift, I.spin, ...Array.from({ length: 8 }, (_, i) => I.fn + i)];
const LEGS = new Uint8Array(SIZE); for (const i of legs) LEGS[i] = 1;
// b moves towards c. The legs may take less, so a reaction never stops a run.
export function mix(b: Body, c: Body, w: number, wLegs = w): Body { for (let i = 0; i < SIZE; i++) b[i] += (c[i] - b[i]) * (LEGS[i] ? wLegs : w); return b; }

export type Mood = 'foco' | 'esforco' | 'susto' | 'raiva' | 'alegria' | 'deboche' | 'tristeza' | 'dor' | 'confianca';
export interface Clip { id: string; name: string; group: string; time: number; loop?: boolean; mood?: Mood; keys: { t: number; b: Body }[]; free?: boolean }
export const CLIPS: Record<string, Clip> = {};
// A key inherits what it does not say from the key before it.
function clip(id: string, name: string, group: string, time: number, keys: [number, Part][], o: Partial<Clip> = {}) {
  let last = Float64Array.from(STANCE); CLIPS[id] = { id, name, group, time, ...o, keys: keys.map(([t, p]) => ({ t, b: last = put(Float64Array.from(last), p) })) };
}
const out = new Float64Array(SIZE);
export function sample(c: Clip, t: number, into: Body = out): Body {
  const K = c.keys, n = K.length, T = K[n - 1].t; if (c.loop) t = ((t % T) + T) % T; if (n === 1 || t <= K[0].t) { into.set(K[0].b); return into; } if (t >= T) { into.set(K[n - 1].b); return into; }
  let i = 1; while (K[i].t < t) i++; const a = K[i - 1], b = K[i], h = b.t - a.t, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = 3 * u2 - 2 * u3, h11 = u3 - u2;
  // Soft tangents: nothing changes speed in one frame.
  const p = i > 1 ? K[i - 2] : c.loop ? { t: K[n - 2].t - T, b: K[n - 2].b } : null, q = i < n - 1 ? K[i + 1] : c.loop ? { t: K[1].t + T, b: K[1].b } : null;
  for (let j = 0; j < SIZE; j++) { const m = p ? (b.b[j] - p.b[j]) / (b.t - p.t) * h * .8 : 0, m2 = q ? (q.b[j] - a.b[j]) / (q.t - a.t) * h * .8 : 0; into[j] = h00 * a.b[j] + h10 * m + h01 * b.b[j] + h11 * m2; }
  return into;
}

// ---- Base
clip('parado', 'Parado', 'Base', 2.4, [[0, {}], [1.2, { drop: .036, an: [-20, 64, 21, 0], af: [18, 68, 21, 0], head: -5 }], [2.4, { drop: .030, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], head: -6 }]], { loop: true });
clip('cansado', 'Parado cansado', 'Base', 1.5, [[0, { drop: .058, lean: 30, head: -22, chest: 4, an: [44, 26, 16, .35], af: [46, 26, 16, .35], spread: .032 }], [.6, { drop: .050, lean: 24, head: -14 }], [1.5, { drop: .058, lean: 30, head: -22 }]], { loop: true, mood: 'dor' });
clip('provocando', 'Provocando', 'Base', 1.8, [[0, {}], [.25, { drop: .018, lean: -5, head: -12, an: [58, 74, 40, -.5], af: [-18, 40, 26, 0], tilt: 9 }], [.5, { an: [66, 102, 36, .2] }], [.75, { an: [58, 74, 40, -.5] }], [1.0, { an: [66, 102, 36, .2] }], [1.3, { an: [58, 74, 40, -.5], tilt: 9 }], [1.8, { drop: .030, lean: 9, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], tilt: 0 }]], { mood: 'deboche' });
clip('olhar', 'Olhar para a bola', 'Base', 2, [[0, { drop: .034, lean: -4, head: -20, an: [-8, 50, 34, 0], af: [30, 56, 34, 0] }], [1, { drop: .040, lean: -6 }], [2, { drop: .034, lean: -4 }]], { loop: true });
// ---- Run (the cycle itself is worked out from the distance travelled)
clip('arranque', 'Arranque', 'Corrida', .3, [[0, { drop: .070, lean: 34, head: -24 }], [.12, { drop: .046, lean: 29, head: -21 }], [.3, { drop: .022, lean: 15, head: -11 }]], { mood: 'esforco' });
clip('corrida', 'Corrida', 'Corrida', 1, [[0, { drop: .012, lean: 15, head: -11, spread: -.012 }]], { loop: true });
clip('costas', 'Corrida para trás', 'Corrida', 1, [[0, { drop: .034, lean: -3, head: -2, spread: .006 }]], { loop: true });
clip('freada', 'Freada', 'Corrida', .3, [[0, { drop: .05, lean: -14, head: 6, an: [40, 50, 42, 0], af: [58, 48, 42, 0], fn: [-.04, 0, 0, 0], ff: [.13, 0, -10, 0] }], [.3, { drop: .032, lean: 6, head: -5, an: [-10, 60, 24, 0], af: [28, 64, 24, 0], ff: [.07, 0, 0, 0] }]], { mood: 'esforco' });
clip('giro', 'Giro', 'Corrida', .26, [[0, { drop: .052, lean: 4, roll: 9, an: [20, 60, 48, 0], af: [-30, 50, 46, 0], chest: 22 }], [.26, { drop: .034, lean: 14, roll: 0, chest: 4 }]], {});
// ---- Air
clip('impulso', 'Impulso', 'Ar', .12, [[0, { drop: -.004, lean: 5, head: -16, hip: -8, chest: 10, spread: .008, an: [70, 60, 24, 0], af: [96, 56, 28, 0], fn: [.03, .03, 36, 0], ff: [-.05, .0, 58, 0] }], [.12, { an: [40, 58, 30, 0], af: [92, 60, 30, 0], fn: [.075, .16, 34, 0], ff: [-.10, .045, 62, 0] }]], { mood: 'esforco' });
clip('subida', 'Subida', 'Ar', .4, [[0, { drop: 0, lean: 10, hip: -8, chest: 10, head: -16, spread: .01, an: [-36, 58, 34, 0], af: [88, 60, 30, 0], fn: [.075, .225, 34, 0], ff: [-.110, .075, 62, 0] }]], { mood: 'esforco' });
clip('queda', 'Queda', 'Ar', .4, [[0, { drop: 0, lean: -2, hip: -8, chest: 10, head: 4, spread: .02, an: [-28, 30, 66, 0], af: [38, 30, 70, 0], fn: [.055, .070, 6, 0], ff: [-.060, .045, 24, 0] }]], {});
clip('pouso_leve', 'Pouso leve', 'Ar', .20, [[0, { drop: .060, lean: 14, an: [-10, 50, 40, 0], af: [24, 52, 40, 0] }], [.07, { drop: .066, lean: 15 }], [.20, { drop: .032, lean: 9, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], {});
clip('pouso_pesado', 'Pouso pesado', 'Ar', .34, [[0, { drop: .11, lean: 22, head: -14, an: [-30, 34, 58, 0], af: [30, 34, 58, 0], spread: .05 }], [.10, { drop: .135, lean: 29, head: -20, an: [6, 30, 46, 0], af: [34, 30, 46, 0] }], [.34, { drop: .032, lean: 9, head: -6, spread: .02, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], { mood: 'esforco' });
// ---- Kicks, in frames of the physics: 1 to 17, contact from 4 to 7. The near foot follows the contact, never these numbers.
type Kick = Partial<Record<'drop' | 'lean' | 'hip' | 'chest' | 'roll' | 'head' | 'nearSwing' | 'nearOut' | 'farSwing' | 'farOut', number[]>>;
const FR = [0, 2, 3, 5, 7, 9, 13, 17], BASEK: Required<Kick> = {
  drop: [0, .024, .033, .042, .019, .005, 0, 0], lean: [4, -7, -9, 4, -5, -13, 0, 4], hip: [0, 26, 34, 2, -20, -27, -10, 0], chest: [0, -20, -27, -4, 18, 26, 8, 0], roll: [0, 3, 5, -3, -9, -10, -3, 0], head: [6, 12, 13, 14, 12, 4, -4, -6],
  nearSwing: [-16, 22, 34, -8, -46, -58, -26, -16], nearOut: [14, 26, 34, 44, 45, 42, 26, 14], farSwing: [20, -36, -52, 6, 58, 70, 34, 20], farOut: [14, 50, 62, 48, 30, 24, 18, 14],
};
function kick(id: string, name: string, o: Kick, mood: Mood = 'esforco', group = 'Chute') {
  const k = { ...BASEK, ...o }; clip(id, name, group, 17, FR.map((f, i) => [f, { drop: k.drop[i], lean: k.lean[i], hip: k.hip[i], chest: k.chest[i], roll: k.roll[i], head: k.head[i], spread: .010, an: [k.nearSwing[i], 40, k.nearOut[i], 0], af: [k.farSwing[i], 48, k.farOut[i], 0], ff: [.020, 0, 0, 0] }]), { mood });
}
kick('chute', 'Chute normal', {});
kick('chute_rasteiro', 'Chute rasteiro', { lean: [6, 2, 4, 18, 16, 8, 6, 5], head: [2, 4, 4, 2, 0, -2, -5, -6], drop: [0, .03, .044, .056, .040, .022, .008, 0], farOut: [14, 56, 70, 58, 40, 30, 20, 14] });
kick('chute_alto', 'Chute alto', { lean: [2, -12, -17, -14, -22, -28, -8, 4], head: [6, 14, 18, 20, 20, 14, 0, -6], roll: [0, 5, 8, -5, -14, -15, -5, 0], farSwing: [20, -48, -66, 10, 74, 92, 44, 20], farOut: [14, 60, 74, 56, 44, 36, 22, 14] });
kick('chute_corrida', 'Chute em corrida', { lean: [12, -2, -4, 12, 6, 2, 8, 12], hip: [0, 32, 42, 4, -26, -34, -12, 0], chest: [0, -28, -36, -6, 24, 34, 12, 0], farSwing: [30, -56, -76, 4, 66, 84, 44, 30], nearSwing: [-26, 34, 50, -10, -58, -72, -36, -26] });
kick('chute_ar', 'Chute no ar', { lean: [2, -16, -22, -10, -14, -18, -6, 0], roll: [0, 8, 14, 10, 4, 0, 0, 0], drop: FR.map(() => 0), nearOut: [24, 46, 62, 70, 70, 60, 40, 24], farOut: [30, 70, 84, 72, 56, 46, 36, 30] });
kick('chute_primeira', 'Chute de primeira', { lean: [4, -4, -4, 0, -10, -16, -4, 4], hip: [0, 18, 22, 0, -28, -36, -14, 0], chest: [0, -12, -16, -2, 26, 36, 14, 0], roll: [0, 8, 12, 2, -12, -14, -4, 0] });
kick('chute_vazio', 'Chute no vazio', { lean: [4, -7, -9, 4, -14, -26, -16, 2], roll: [0, 3, 5, -3, -16, -22, -12, 0], hip: [0, 26, 34, 2, -34, -52, -30, 0], chest: [0, -20, -27, -4, 26, 30, 14, 0], nearOut: [14, 26, 34, 44, 70, 86, 60, 14], farOut: [14, 50, 62, 48, 66, 84, 56, 14] }, 'susto');
kick('chute_poder', 'Chutar com poder', { lean: [2, -16, -24, -2, -12, -22, -4, 4], hip: [0, 36, 48, 4, -32, -42, -16, 0], chest: [0, -34, -46, -8, 34, 46, 18, 0], roll: [0, 6, 10, -4, -14, -16, -5, 0], farSwing: [20, -60, -88, 0, 84, 108, 50, 20], farOut: [14, 64, 80, 56, 40, 34, 22, 14], nearSwing: [-16, 40, 60, -8, -70, -88, -40, -16] }, 'raiva', 'Poder');
export const kickWeight = (f: number) => !f ? 0 : f < 2 ? f / 2 : f > 13 ? Math.max(0, (17 - f) / 4) : 1;
// ---- Headers: the event is the contact, so the clip starts at its strongest point. The wind-up is the "prep" of the animator.
clip('cabeca_prep', 'Armar cabeceio', '', 1, [[0, { drop: .022, lean: -17, head: 12, an: [10, 60, 58, 0], af: [28, 60, 58, 0] }]], { mood: 'esforco' });
clip('cabeca_pe', 'Cabeceio em pé', 'Cabeça', .38, [[0, { drop: .010, lean: 20, head: 14, an: [-44, 60, 44, 0], af: [-30, 60, 44, 0] }], [.08, { lean: 30, head: 20, an: [-60, 50, 40, 0], af: [-48, 50, 40, 0] }], [.38, { drop: .030, lean: 9, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], { mood: 'esforco' });
clip('cabeca_ar', 'Cabeceio no ar', 'Cabeça', .42, [[0, { drop: 0, lean: 22, head: 16, an: [-54, 56, 52, 0], af: [-40, 56, 52, 0], fn: [-.09, .15, 60, 0], ff: [-.12, .11, 66, 0] }], [.09, { lean: 34, head: 22, fn: [.05, .10, 34, 0], ff: [.02, .08, 40, 0] }], [.42, { lean: 2, head: 0, an: [-28, 30, 60, 0], af: [30, 30, 62, 0], fn: [.05, .07, 8, 0], ff: [-.05, .05, 24, 0] }]], { mood: 'esforco' });
clip('peixinho', 'Cabeceio de peixinho', 'Cabeça', .52, [[0, { drop: 0, lean: 16, head: -30, dive: 34, an: [150, 20, 34, 0], af: [146, 20, 34, 0], fn: [-.05, .05, 74, 0], ff: [-.08, .06, 74, 0] }], [.10, { dive: 62, head: -44, lean: 10 }], [.28, { dive: 50, an: [100, 40, 44, 0], af: [96, 40, 44, 0] }], [.52, { dive: 0, lean: 6, head: -4, an: [-28, 30, 60, 0], af: [30, 30, 62, 0], fn: [.05, .07, 8, 0], ff: [-.05, .05, 24, 0] }]], { mood: 'esforco' });
// ---- Powers
clip('pegar', 'Pegar poder', 'Poder', .42, [[0, { lean: -2, head: -14, an: [120, 40, 24, 0], af: [-20, 60, 26, 0] }], [.10, { an: [148, 20, 16, 0], lift: .01 }], [.22, { an: [70, 118, 26, .35], lean: 10 }], [.42, { an: [-22, 62, 20, 0], af: [20, 66, 20, 0], lean: 9, head: -6, lift: 0 }]], { mood: 'confianca' });
clip('ativar', 'Ativar poder', 'Poder', .62, [[0, { drop: .07, lean: 26, head: 8, an: [40, 110, 20, .5], af: [40, 110, 20, .5] }], [.12, { drop: .085, lean: 30 }], [.26, { drop: .004, lean: -15, head: -22, an: [-30, 74, 66, -.3], af: [-26, 74, 66, -.3], spread: .05 }], [.44, { drop: .012, lean: -12 }], [.62, { drop: .030, lean: 9, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], spread: .02 }]], { mood: 'raiva' });
clip('sofrer', 'Sofrer o poder do rival', 'Poder', .60, [[0, { drop: .03, lean: -20, head: 14, an: [70, 84, 36, .55], af: [76, 84, 36, .55] }], [.10, { lean: -28, head: 20, ff: [.02, .05, 0, 0] }], [.34, { lean: -12, head: 8, ff: [.06, 0, 0, 0] }], [.60, { drop: .03, lean: 9, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], { mood: 'susto' });
// ---- Reactions
clip('desequilibrio', 'Desequilíbrio', 'Reação', .56, [[0, { lean: -22, roll: 10, head: 10, an: [60, 30, 78, -.4], af: [-40, 30, 70, -.4], fn: [.10, .09, -8, 0] }], [.16, { lean: 20, roll: -12, an: [-30, 40, 82, -.4], af: [70, 40, 74, -.4], fn: [.02, .02, 0, 0] }], [.34, { lean: -6, roll: 5 }], [.56, { lean: 9, roll: 0, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], fn: [-.052, 0, 0, 0] }]], { mood: 'susto' });
clip('empurrado', 'Empurrado', 'Reação', .4, [[0, { drop: .044, lean: 20, roll: -7, chest: 30, head: -4, an: [56, 70, 34, .3], af: [-20, 60, 40, 0], fn: [-.10, 0, 14, 0], ff: [.07, 0, 0, 0] }], [.2, { drop: .050, lean: 23 }], [.4, { drop: .044, lean: 20 }]], { loop: true, mood: 'esforco' });
clip('bloqueio', 'Bloqueio', 'Reação', .40, [[0, { drop: .05, lean: -6, head: 14, an: [38, 104, 22, .75], af: [40, 104, 22, .75], hip: -14, chest: 14 }], [.10, { drop: .062, lean: -13 }], [.40, { drop: .030, lean: 9, head: -6, hip: -6, chest: 8, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], { mood: 'dor' });
clip('defesa', 'Defesa em cima da linha', 'Reação', .62, [[0, { drop: .09, lean: 6, head: -8, an: [30, 20, 78, -.7], af: [30, 20, 78, -.7], spread: .07 }], [.14, { drop: .10 }], [.30, { drop: .02, lean: -6, an: [-20, 96, 50, 0], af: [-20, 96, 50, 0] }], [.62, { drop: .03, lean: 9, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], spread: .02 }]], { mood: 'raiva' });
clip('lamento', 'Lamento', 'Reação', 1.5, [[0, {}], [.42, { drop: .018, lean: -5, head: 17, hip: 0, chest: 0, an: [146, 104, 44, .62], af: [146, 104, 44, .62] }], [1.0, { lean: -8, head: 20 }], [1.5, { lean: -4, head: 16 }]], { mood: 'tristeza' });
clip('quase', 'Quase', '', .7, [[0, { lean: -4 }], [.14, { lean: -8, head: 10, an: [146, 104, 44, .62], af: [146, 104, 44, .62] }], [.46, { lean: 4, head: 14 }], [.70, { lean: 9, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }]], { mood: 'dor' });
// ---- Match
clip('entrada', 'Entrada', 'Partida', 3.0, [[0, { an: [-10, 40, 24, 0], af: [10, 40, 24, 0] }], [.35, { drop: .05, an: [-40, 50, 34, 0], af: [-40, 50, 34, 0] }], [.52, { drop: 0, lift: .10, an: [110, 50, 34, 0], af: [110, 50, 34, 0], fn: [-.05, 0, 40, 0], ff: [.05, 0, 40, 0] }], [.70, { drop: .05, lift: 0, an: [-20, 50, 30, 0], af: [-20, 50, 30, 0], fn: [-.052, 0, 0, 0], ff: [.06, 0, 0, 0] }], [.88, { drop: 0, lift: .10, an: [110, 50, 34, 0], af: [110, 50, 34, 0], fn: [-.05, 0, 40, 0], ff: [.05, 0, 40, 0] }], [1.08, { drop: .045, lift: 0, an: [-10, 60, 30, 0], af: [-10, 60, 30, 0], fn: [-.052, 0, 0, 0], ff: [.06, 0, 0, 0] }], [1.45, { drop: .02, an: [34, 118, 30, .55], af: [34, 118, 30, .55], head: 4, lean: 4 }], [1.62, { an: [44, 92, 34, .5], af: [44, 92, 34, .5] }], [1.8, { an: [34, 118, 30, .55], af: [34, 118, 30, .55] }], [2.3, { drop: .04, lean: 14, head: -10, an: [-22, 62, 20, 0], af: [20, 66, 20, 0] }], [3.0, { drop: .044, lean: 15 }]], { mood: 'confianca' });
clip('festa', 'Comemoração curta', 'Partida', 1.69, [[0, { drop: .05, lean: 16, head: 8, hip: 0, chest: 0, spread: .028, an: [-30, 70, 16, 0], af: [-30, 70, 16, 0] }], [.24, { drop: 0, lift: .05, lean: -9, head: -15, chest: 6, an: [168, 34, 26, 0], af: [150, 34, 26, 0], fn: [-.04, 0, 30, 0], ff: [.04, 0, 30, 0] }], [.40, { lift: .13, chest: 9, fn: [-.04, .05, 44, 0], ff: [.05, .02, 40, 0] }], [.62, { drop: .02, lift: 0, chest: 0, an: [150, 40, 26, 0], af: [168, 34, 26, 0], fn: [-.05, 0, 0, 0], ff: [.05, 0, 0, 0] }], [.84, { drop: 0, lift: .13, chest: -9, fn: [-.04, .02, 40, 0], ff: [.05, .05, 44, 0] }], [1.06, { drop: .02, lift: 0, chest: 0, an: [168, 34, 26, 0], af: [150, 34, 26, 0], fn: [-.05, 0, 0, 0], ff: [.05, 0, 0, 0] }], [1.28, { drop: 0, lift: .13, chest: 9, fn: [-.04, .05, 44, 0], ff: [.05, .02, 40, 0] }], [1.69, { drop: .02, lift: 0, chest: 0, fn: [-.05, 0, 0, 0], ff: [.05, 0, 0, 0] }]], { mood: 'alegria' });
clip('vitoria', 'Vitória', 'Partida', 2.4, [[0, { drop: .05, lean: 14, an: [-20, 90, 20, 0], af: [-20, 90, 20, 0], hip: 0, chest: 0 }], [.3, { drop: 0, lean: -10, head: -16, an: [172, 16, 30, 0], af: [172, 16, 30, 0], spread: .05 }], [.9, { drop: .012, an: [166, 24, 36, 0], af: [166, 24, 36, 0], roll: 4 }], [1.5, { drop: 0, an: [172, 16, 30, 0], af: [172, 16, 30, 0], roll: -4 }], [2.4, { drop: .010, an: [168, 20, 33, 0], af: [168, 20, 33, 0], roll: 0 }]], { mood: 'alegria' });
clip('derrota', 'Derrota', 'Partida', 2.4, [[0, {}], [.5, { drop: .05, lean: 26, head: 26, hip: 0, chest: 0, an: [30, 20, 12, .2], af: [30, 20, 12, .2] }], [1.4, { drop: .058, lean: 30, head: 30 }], [2.4, { drop: .05, lean: 27, head: 27 }]], { mood: 'tristeza' });
// ---- Places
clip('beira', 'Equilíbrio na beira', 'Ambiente', .9, [[0, { drop: .03, lean: -8, roll: 5, an: [70, 14, 82, -.9], af: [-30, 14, 82, -.9], head: 6 }], [.22, { lean: 6, roll: -4, an: [120, 14, 76, -.9], af: [30, 14, 76, -.9] }], [.45, { lean: -8, roll: 5, an: [30, 14, 82, -.9], af: [90, 14, 82, -.9] }], [.68, { lean: 6, roll: -4, an: [-30, 14, 76, -.9], af: [140, 14, 76, -.9] }], [.9, { lean: -8, roll: 5, an: [70, 14, 82, -.9], af: [-30, 14, 82, -.9] }]], { loop: true, mood: 'susto' });
clip('escorregao', 'Escorregão', 'Ambiente', .7, [[0, { lean: -10, head: 4, an: [30, 20, 60, -.4], af: [-20, 20, 60, -.4], ff: [.14, .02, -14, 0] }], [.14, { lean: -30, dive: -14, head: 18, drop: .06, an: [90, 20, 80, -.6], af: [60, 20, 80, -.6], ff: [.22, .10, -30, 0] }], [.36, { lean: -8, dive: 0, drop: .10, an: [-20, 30, 74, -.4], af: [40, 30, 74, -.4], ff: [.10, 0, 0, 0] }], [.7, { lean: 9, drop: .03, head: -6, an: [-22, 62, 20, 0], af: [20, 66, 20, 0], ff: [.06, 0, 0, 0] }]], { mood: 'susto' });

// ---- Celebrations: 16 pieces to collect. All loop, so they fill any wait.
const P2 = (a: number[], b = a): Part => ({ an: a, af: b }), up0: Part = { fn: [-.05, 0, 0, 0], ff: [.05, 0, 0, 0] };
const party = (id: string, name: string, time: number, keys: [number, Part][], mood: Mood = 'alegria') => clip('festa_' + id, name, 'Comemoração', time, keys, { loop: true, mood });
party('aviao', 'Avião', 1.2, [[0, { ...P2([20, 6, 86, -1.2]), lean: 16, head: -14, roll: 16, hip: 0, chest: 0, drop: .03, ...up0 }], [.3, { fn: [.02, .09, 20, 0] }], [.6, { roll: -16, fn: [-.02, 0, 0, 0] }], [.9, { ff: [.02, .09, 20, 0] }], [1.2, { roll: 16, ff: [.05, 0, 0, 0] }]]);
party('joelhos', 'De joelhos', 1.8, [[0, { drop: .205, lean: -14, head: -20, hip: 0, chest: 0, ...P2([-30, 20, 62, -.6]), fn: [-.20, .02, 78, 0], ff: [-.20, .02, 78, 0], spread: .03 }], [.9, { lean: -20, head: -26, ...P2([-20, 24, 74, -.6]) }], [1.8, { lean: -14, head: -20, ...P2([-30, 20, 62, -.6]) }]]);
party('mortal', 'Mortal para trás', 1.6, [[0, { drop: .09, lean: 24, hip: 0, chest: 0, ...P2([-50, 20, 20, 0]), ...up0, dive: 0, lift: 0 }], [.22, { drop: 0, lean: -10, ...P2([170, 10, 20, 0]), lift: .10 }], [.40, { dive: -130, lift: .42, lean: 20, ...P2([60, 80, 20, .3]), fn: [.10, .22, 40, 0], ff: [.10, .22, 40, 0] }], [.58, { dive: -270, lift: .36 }], [.76, { dive: -360, lift: .04, lean: 6, ...P2([40, 30, 50, 0]), fn: [-.05, .04, 10, 0], ff: [.05, .04, 10, 0] }], [.90, { lift: 0, drop: .12, lean: 24, fn: [-.05, 0, 0, 0], ff: [.05, 0, 0, 0] }], [1.2, { drop: .01, lean: -8, ...P2([166, 16, 34, 0]) }], [1.599, { drop: .02, lean: -6 }]]);
party('coracao', 'Coração', 1.4, [[0, { drop: .02, lean: 0, hip: 0, chest: 0, head: -8, ...P2([118, 72, 46, .95]), ...up0, tilt: 7 }], [.35, { ...P2([112, 66, 46, .9]) }], [.7, { ...P2([118, 72, 46, .95]), tilt: -7 }], [1.05, { ...P2([112, 66, 46, .9]) }], [1.4, { ...P2([118, 72, 46, .95]), tilt: 7 }]]);
party('passinho', 'Passinho', .96, [[0, { drop: .05, lean: 10, hip: 16, chest: -16, ...P2([30, 80, 24, 0], [-30, 70, 24, 0]), fn: [.06, .07, 10, .02], ff: [-.02, 0, 0, 0] }], [.24, { drop: .03, hip: 0, chest: 0, fn: [.02, 0, 0, .05], ff: [-.02, 0, 0, .03] }], [.48, { drop: .05, hip: -16, chest: 16, ...P2([-30, 70, 24, 0], [30, 80, 24, 0]), fn: [-.02, 0, 0, 0], ff: [.06, .07, 10, .02] }], [.72, { drop: .03, hip: 0, chest: 0, fn: [-.02, 0, 0, .03], ff: [.02, 0, 0, .05] }], [.96, { drop: .05, hip: 16, chest: -16, ...P2([30, 80, 24, 0], [-30, 70, 24, 0]), fn: [.06, .07, 10, .02], ff: [-.02, 0, 0, 0] }]], 'confianca');
party('robo', 'Robô', 1.6, [[0, { drop: .01, lean: 0, hip: 0, chest: 20, head: 0, ...P2([0, 90, 10, 0], [90, 0, 10, 0]), ...up0, turn: 24 }], [.30, {}], [.40, { chest: -20, ...P2([90, 0, 10, 0], [0, 90, 10, 0]), turn: -24 }], [.76, {}], [.84, { chest: 0, ...P2([0, 170, 60, 0], [0, 170, 60, 0]), turn: 0, lean: 14 }], [1.14, {}], [1.24, { ...P2([0, 90, 10, 0], [0, 90, 10, 0]), lean: 0 }], [1.6, { chest: 20, ...P2([0, 90, 10, 0], [90, 0, 10, 0]), turn: 24 }]], 'foco');
party('samba', 'Samba no pé', .8, [[0, { drop: .045, lean: 6, hip: 20, chest: -20, roll: 8, ...P2([10, 80, 60, 0], [40, 80, 60, 0]), fn: [.05, .025, 20, .02], ff: [-.04, 0, 0, 0] }], [.2, { drop: .02, roll: 0, fn: [-.04, 0, 0, 0], ff: [0, .03, 24, 0] }], [.4, { drop: .045, hip: -20, chest: 20, roll: -8, ...P2([40, 80, 60, 0], [10, 80, 60, 0]), ff: [.05, .025, 20, .02] }], [.6, { drop: .02, roll: 0, ff: [-.04, 0, 0, 0], fn: [0, .03, 24, 0] }], [.8, { drop: .045, hip: 20, chest: -20, roll: 8, ...P2([10, 80, 60, 0], [40, 80, 60, 0]), fn: [.05, .025, 20, .02] }]]);
party('arqueiro', 'Arqueiro', 1.8, [[0, { drop: .05, lean: -4, hip: 0, chest: -24, head: -12, af: [98, 4, 12, 0], an: [84, 30, 20, .3], fn: [-.09, 0, 0, 0], ff: [.10, 0, 0, 0] }], [.8, { an: [40, 128, 84, .2], lean: -9 }], [1.05, {}], [1.12, { an: [10, 100, 88, -.4], lean: -2 }], [1.8, { an: [84, 30, 20, .3], lean: -4 }]], 'foco');
party('nene', 'Embala neném', 1.4, [[0, { drop: .02, lean: 4, hip: 0, chest: 14, roll: 6, head: 10, ...P2([46, 74, 18, 1.0], [40, 80, 18, 1.0]), ...up0 }], [.7, { chest: -14, roll: -6 }], [1.4, { chest: 14, roll: 6 }]]);
party('luneta', 'Luneta', 2, [[0, { drop: .02, lean: 4, hip: 0, chest: 12, head: -4, an: [112, 56, 18, .35], af: [98, 100, 26, .7], ...up0, turn: 10 }], [.7, { turn: -20, chest: -6 }], [1.3, { turn: 26, chest: 20 }], [2, { turn: 10, chest: 12 }]], 'deboche');
party('silencio', 'Silêncio', 1.8, [[0, { drop: .014, lean: 4, hip: 0, chest: 4, head: 2, an: [62, 122, 22, .62], af: [-6, 26, 14, 0], ...up0, turn: -14 }], [.9, { turn: 14, head: -2 }], [1.8, { turn: -14, head: 2 }]], 'deboche');
party('peito', 'Mão no peito', 1.2, [[0, { drop: .014, lean: -4, hip: 0, chest: 0, head: -12, an: [34, 116, 24, 1.0], af: [176, 6, 22, 0], ...up0 }], [.2, { an: [44, 92, 26, .8] }], [.4, { an: [34, 116, 24, 1.0] }], [.6, { an: [44, 92, 26, .8] }], [.8, { an: [34, 116, 24, 1.0] }], [1.2, {}]], 'confianca');
party('guitarra', 'Guitarra', .5, [[0, { drop: .07, lean: -14, hip: 10, chest: -6, head: 14, an: [18, 84, 24, .8], af: [66, 70, 46, 0], fn: [-.10, 0, 0, 0], ff: [.11, 0, 0, 0] }], [.12, { an: [30, 66, 26, .8] }], [.25, { an: [18, 84, 24, .8], head: 4 }], [.37, { an: [30, 66, 26, .8] }], [.5, { an: [18, 84, 24, .8], head: 14 }]], 'raiva');
party('reverencia', 'Reverência', 2.2, [[0, { drop: .01, lean: 2, hip: 0, chest: 0, head: -6, ...P2([10, 20, 70, -.6]), ...up0 }], [.5, { lean: 46, head: 24, drop: .03, an: [34, 104, 18, .9], af: [-30, 10, 70, -.6] }], [1.1, { lean: 50, head: 28 }], [1.6, { lean: 2, head: -10, drop: .01, ...P2([10, 20, 70, -.6]) }], [2.2, { head: -6 }]], 'confianca');
party('estatua', 'Estátua', 2.4, [[0, { drop: 0, lean: -7, hip: 0, chest: 0, head: -8, ...P2([44, 104, 14, 1.05], [36, 108, 14, 1.05]), fn: [-.02, 0, 0, .03], ff: [.02, 0, 0, .03] }], [1.2, { lean: -8, head: -10 }], [2.4, { lean: -7, head: -8 }]], 'confianca');
party('raio', 'Raio', 2, [[0, { drop: .035, lean: -10, hip: -10, chest: -20, roll: -8, head: -18, af: [140, 4, 44, -.7], an: [40, 126, 80, .1], fn: [-.10, 0, 0, 0], ff: [.10, 0, 0, 0] }], [.5, { drop: .045, lean: -13 }], [1, { drop: .035, lean: -10 }], [2, {}]], 'confianca');
export const PARTIES = Object.values(CLIPS).filter(c => c.group === 'Comemoração').map(c => ({ id: c.id.slice(6), name: c.name }));
// The chosen celebration is one of these, so it counts as one animation of the base list.
export const BASE_CLIPS = [...Object.values(CLIPS).filter(c => c.group && c.group !== 'Comemoração').map(c => c.id), 'festa_escolhida'];

// ---- Run cycle, by geometry. The foot rolls heel, sole, toe over one fixed point of the ground, so it cannot slide.
export const DUTY = .26, HALF = .150, ANK = .062, BALL = .070, HEEL = -.040, STRIDE = 2 * HALF / DUTY; // STRIDE: model units per cycle
const RAD = Math.PI / 180, STRIKE = -13, OFF = 44;
// Toes point out a little. The roll of the foot goes along the foot, the step goes along the pitch.
export const SPLAY = 7;
// Ankle when the point p (from the ankle, along the sole) rests on the ground at `at`, with the foot turned by `toe` degrees.
export const rollOver = (at: number, p: number, toe: number) => { const a = toe * RAD, c = Math.cos(a), s = Math.sin(a); return { fwd: at, p, roll: p - (p * c - ANK * s), up: p * s + ANK * c - ANK, toe }; };
export function runFoot(u: number) {
  u = ((u % 1) + 1) % 1; const plant = (t: number) => { const at = HALF - 2 * HALF * t; if (t < .22) return rollOver(at, HEEL, STRIKE * (1 - t / .22)); return t < .5 ? rollOver(at, 0, 0) : rollOver(at, BALL, OFF * ((t - .5) / .5) ** 1.6); };
  if (u < DUTY) return plant(u / DUTY);
  // The heel folds under the hip, then the knee drives forward and the foot reaches back to meet the ground.
  const t = (u - DUTY) / (1 - DUTY), a = plant(.9999), b = plant(0), w = Math.sin(Math.PI * t ** .82);
  return { p: 0, roll: lerp(a.roll, b.roll, smooth(0, 1, t)), fwd: lerp(a.fwd, b.fwd, .5 - .5 * Math.cos(Math.PI * t)) - .045 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t), up: lerp(a.up, b.up, smooth(0, 1, t)) * (1 - w * .3) + .195 * w, toe: lerp(OFF, STRIKE, smooth(0, .9, t)) + 26 * w * (1 - t) };
}
