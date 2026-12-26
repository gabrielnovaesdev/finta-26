import type { Setup } from '../src/ai/build.ts';
import { BASE } from '../src/data/kit.ts';
export { COUNTS, grade, levelOf, migrate } from '../src/meta/save.ts';
export const Store0 = (data: Record<string, string>) => ({ getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } });
export const setup = (o: Partial<Setup> = {}): Setup => ({ mode: 'free', seed: 11, arena: 'luzes', level: 'normal', rival: 'farol', time: 60, goals: 5, me: { name: 'HERO', look: BASE }, foe: { name: 'FAROL', look: BASE }, ...o });
