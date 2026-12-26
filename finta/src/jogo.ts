// Types of the bridge (public/ponte.js). Only what the proof reads.
export interface Look { skin: number; gaze: number; shorts: number; hair: number; hairColor: string; eyes: number; mouth: number; clothes: number; shoes: number; hat: number; body: number }
export interface Char { x: number; y: number; vx: number; vy: number; width: number; height: number; scale: number; isGrounded: boolean; facing: number; isKicking: boolean; frame: number; hit?: boolean; celebrateTimer: number; look: Look; impact?: { frame: number; ticks: number } }
export interface Ball { x: number; y: number; vx: number; vy: number; radius: number; angle?: number; comet?: number }
export interface Bridge {
  Kit: { palette: string[][]; boots: string[]; shortsTone(n: number, main: string, shorts: string, pulse: string): [string, string]; irisTone(g: number, a: number, pulse: string): string };
  tones: string[]; BODY: Record<string, number>; DEUS: Partial<Look>;
  Camera: { view: { zoom: number; left: number }; fit(c: HTMLCanvasElement): void };
  Powers: { state: { bars: Record<'player' | 'bot', number>; freeze: number } };
  WIDTH: number; HEIGHT: number; GROUND: number;
  draw3d: (() => void) | null; lift?: (side: 'player' | 'bot') => number;
  readonly state: { active: boolean; training?: unknown; player: Char; bot: Char; ball: Ball };
  readonly counting: boolean; readonly scored: boolean; readonly goalAge: number; readonly map: { platforms: { x: number; y: number; width: number; height: number }[] };
  readonly shake: number; readonly still: boolean; readonly blend: number;
  before: { player: Partial<Char>; bot: Partial<Char>; ball: Partial<Ball> };
  foot(char: Pick<Char, 'x' | 'y' | 'width' | 'height' | 'facing' | 'scale'>, frame: number): { x: number; y: number };
  paint2d(): void; overlay(c: CanvasRenderingContext2D): void; moveCamera(): void;
}
declare global { interface Window { Ponte?: Bridge } }
