export { COUNTS, grade, levelOf, migrate } from '../src/meta/save.ts';
export const Store0 = (data: Record<string, string>) => ({ getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } });
