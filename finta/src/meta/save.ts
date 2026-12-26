// One versioned save. It reads the five saves of the published game once and never erases them.
import { BASE, DEUS, type Look } from '../data/kit.ts';
import type { LevelId } from '../data/levels.ts';

export interface Outfit { name: string; look: Look }
export interface CupState { seed: number; level: LevelId; rivals: string[]; games: [number, number][]; paid: string[] }
export interface Settings {
  volume: number; crowd: number; music: number; voice: boolean; muted: boolean; quality: 'auto' | 'low' | 'mid' | 'high'; shake: boolean; still: boolean; zoom: boolean; vision: 'normal' | 'contrast'; text: number; lang: 'pt' | 'en' | 'es'; rumble: boolean; classic: boolean;
  keys: Record<string, string[]>; level: LevelId;
}
export interface Save {
  v: 2; look: Look; name: string; number: number; crest: string; made: boolean; outfits: Outfit[]; owned: string[];
  xp: number; coins: number; matches: number; wins: number; streak: number; best: number; proWins: number; picks: number;
  stars: Record<string, number>; powers: string[]; night: number; cup: CupState | null; titles: Record<LevelId, number>; trained: boolean;
  count: Record<string, number>; feats: Record<string, number>; album: string[]; pages: string[]; skill: Record<string, number>; league: unknown;
  daily: { day: number; done: number; week: number }; seen: string[]; habits: number[]; arenas: unknown[]; settings: Settings;
}
export const KEYS: Record<string, string[]> = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp'], kick: ['Space', 'KeyJ'],
  left2: ['Numpad4'], right2: ['Numpad6'], jump2: ['Numpad8'], kick2: ['Numpad0', 'NumpadEnter'], pause: ['Escape', 'KeyP'],
};
export const fresh = (): Save => ({
  v: 2, look: { ...BASE }, name: 'HERO', number: 10, crest: '', made: false, outfits: [], owned: [], xp: 0, coins: 0, matches: 0, wins: 0, streak: 0, best: 0, proWins: 0, picks: 0,
  stars: {}, powers: [], night: 0, cup: null, titles: { easy: 0, normal: 0, hard: 0, pro: 0 }, trained: false, count: {}, feats: {}, album: [], pages: [], skill: {}, league: null,
  daily: { day: 0, done: 0, week: 0 }, seen: [], habits: [], arenas: [],
  settings: { volume: .8, crowd: .6, music: .5, voice: true, muted: false, quality: 'auto', shake: true, still: false, zoom: true, vision: 'normal', text: 1, lang: 'pt', rumble: true, classic: false, keys: structuredClone(KEYS), level: 'normal' },
});

// XP: the next level costs 250 + 90 per level already reached.
export const need = (level: number) => 250 + 90 * level;
export const xpAt = (level: number) => { let xp = 0; for (let l = 1; l < level; l++) xp += need(l); return xp; };
export function levelOf(xp: number) { let level = 1; while (level < 99 && xp >= need(level)) xp -= need(level++); return { level, into: xp, next: need(level) }; }

type Box = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'finta26-save';
const parse = (s: string | null) => { try { const v = JSON.parse(s ?? 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const whole = (v: unknown, max = 1e9) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v as number))) : 0;

// Rarity of the 136 pieces of the published game, by category and number.
export function grade(id: string, n: number): number {
  if (!n) return 0;
  if ((DEUS as Record<string, number>)[id] === n) return 7;
  if (id === 'skin') return n <= 7 ? 0 : [1, 2, 3, 4, 6][n - 8] ?? 0;
  if (id === 'shoes') return [0, 2, 0, 1, 1, 2, 2, 1, 3, 0, 3, 4, 4, 5, 6][n] ?? 0;
  if (id === 'hair') return [0, 1, 0, 0, 0, 2, 1, 2, 2, 1, 3, 3, 2, 2, 1, 3, 4, 5, 6][n] ?? 0;
  return [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 5, 6, 6][n] ?? 0;
}
export const COUNTS: Record<string, number> = { body: 13, skin: 12, hair: 19, gaze: 13, eyes: 12, mouth: 12, hat: 13, clothes: 14, shorts: 13, shoes: 15 };

// The published career: what was open there stays open here, and the level keeps its number.
export function migrate(box: Box): Save | null {
  const old = parse(box.getItem('finta26-progress')), man = parse(box.getItem('finta26.character')), cup = parse(box.getItem('finta26-copa')), sound = parse(box.getItem('finta26-som'));
  const trained = box.getItem('finta26-treino') === '1', muted = box.getItem('finta26.sound') === 'off';
  if (!old && !man && !cup && !sound && !trained) return null;
  const s = fresh();
  if (man) { for (const id of Object.keys(COUNTS)) s.look[id] = Math.min(COUNTS[id], whole(parseInt(man[id]))); if (/^#[0-9a-f]{6}$/i.test(man.hairColor)) s.look.hairColor = man.hairColor; if (man.nome) s.name = String(man.nome).slice(0, 14); s.made = true; }
  const xp = whole(old?.xp); let level = 1, rest = xp; while (rest >= 200 + level * 80) rest -= 200 + level++ * 80;
  s.xp = xpAt(level) + Math.floor(rest / (200 + level * 80) * need(level));
  Object.assign(s, { matches: whole(old?.matches), wins: whole(old?.wins), streak: whole(old?.streak), best: whole(old?.best), proWins: whole(old?.proWins), trained });
  const open = [1, 1, 1, 2, 4, 7, 10], owned = new Set<string>((Array.isArray(old?.owned) ? old.owned : []).filter((x: unknown) => typeof x === 'string'));
  for (const [id, n] of Object.entries(COUNTS)) for (let k = 1; k <= n; k++) { const g = grade(id, k); if (g === 7 ? s.proWins > 0 : level >= open[g]) owned.add(id + ':' + k); }
  for (const id of Object.keys(COUNTS)) if (s.look[id] && grade(id, s.look[id] as number) < 7) owned.add(id + ':' + s.look[id]); // worn pieces stay
  s.owned = [...owned];
  // Rungs of the ladder become stars of the four chapter bosses.
  const rung = s.proWins ? 4 : whole(old?.rung, 4); ['farol', 'bigorna', 'mare', 'eclipse'].slice(0, rung).forEach(id => { s.stars[id] = 1; });
  if (cup?.titles) for (const l of ['easy', 'normal', 'hard'] as const) s.titles[l] = whole(cup.titles[l]);
  if (Number.isFinite(sound?.volume)) s.settings.volume = Math.min(1, Math.max(0, sound.volume)); if (Number.isFinite(sound?.crowd)) s.settings.crowd = Math.min(1, Math.max(0, sound.crowd));
  s.settings.muted = muted; s.count.goals = 0; s.seen = trained || s.matches ? ['tutorial'] : [];
  return s;
}
// Any missing or broken field falls back to a new one, field by field.
function repair(raw: any): Save {
  const base = fresh() as any;
  for (const k of Object.keys(base)) {
    const a = base[k], b = raw?.[k]; if (b === undefined || k === 'v') continue;
    if (a === null || k === 'league') base[k] = b;
    else if (Array.isArray(a)) { if (Array.isArray(b)) base[k] = b; }
    else if (typeof a === 'object') { if (b && typeof b === 'object' && !Array.isArray(b)) base[k] = { ...a, ...b }; }
    else if (typeof a === typeof b && (typeof b !== 'number' || Number.isFinite(b))) base[k] = b;
  }
  base.settings.keys = { ...structuredClone(KEYS), ...base.settings.keys }; return base;
}
class Store {
  data: Save = fresh(); memory = false; private box: Box | null = null;
  open(box: Box | null) {
    this.box = box; if (!box) { this.memory = true; return this; }
    try {
      const raw = box.getItem(KEY), saved = parse(raw);
      if (saved?.v === 2) this.data = repair(saved);
      else { if (raw) box.setItem(KEY + '-copia', raw); this.data = migrate(box) ?? fresh(); this.write(); }
    } catch { this.memory = true; }
    return this;
  }
  write() { try { this.box?.setItem(KEY, JSON.stringify(this.data)); if (this.box) this.memory = false; } catch { this.memory = true; } }
  bump(key: string, by = 1) { this.data.count[key] = (this.data.count[key] ?? 0) + by; }
  export() { return JSON.stringify(this.data); }
  import(text: string) { const raw = parse(text); if (raw?.v !== 2) return false; this.data = repair(raw); this.write(); return true; }
  erase() { this.data = fresh(); this.data.seen = []; this.write(); }
}
export const store = new Store();
