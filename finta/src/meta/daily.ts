// One situation a day and one cup a week, the same for everyone, drawn from the date. There is no server and nothing to miss:
// a day that passes takes nothing away.
import { Dice } from '../sim/field.ts';
import type { Setup } from '../ai/build.ts';
import type { LevelId } from '../data/levels.ts';
import { ARENAS } from '../data/arenas.ts';
import { RIVALS, rivalOf } from '../data/rivals.ts';
import { MODS } from '../data/variacoes.ts';
import { GOALS } from '../data/goals.ts';
import type { Diary } from './diary.ts';
import { store } from './save.ts';

export const dayOf = (t = new Date()) => Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / 864e5), weekOf = (day = dayOf()) => Math.floor((day + 3) / 7);
export interface Daily { day: number; rival: string; arena: string; level: LevelId; title: string; text: string; fill: Record<string, string>; goal: string | null; start?: Setup['start']; mods: string[]; time: number; goals: number }
export function dailyOf(day: number): Daily {
  const d = new Dice(day * 2654435761), pick = <T>(l: T[]) => l[Math.floor(d.next() * l.length)], rival = pick(RIVALS), arena = d.next() < .5 ? rival.arena : pick(ARENAS.filter(a => a.chapter)).id, kind = Math.floor(d.next() * 5), base = { day, rival: rival.id, arena, level: 'normal' as LevelId, goal: null, fill: { n: rival.name } as Record<string, string>, mods: [] as string[], time: 60, goals: 5 };
  if (kind === 0) return { ...base, title: 'Ainda dá', text: 'Faltam 30 segundos e {n} vence por 2 a 1. Vire.', start: { score: [1, 2], timer: 30 } };
  if (kind === 1) return { ...base, title: 'Segura', text: 'Você vence {n} por 2 a 1. Faltam 30 segundos no Difícil.', level: 'hard', start: { score: [2, 1], timer: 30 } };
  if (kind === 2) return { ...base, title: 'Tudo igual', text: '2 a 2 contra {n}. Quem marcar vence.', start: { score: [2, 2], timer: 45 }, goals: 3 };
  if (kind === 3) { const mod = pick(MODS.filter(m => m.id !== 'classico' && m.id !== 'cabeca')); return { ...base, title: mod.name, text: '{t}. Vença {n}.', fill: { ...base.fill, t: mod.text }, mods: [mod.id] }; }
  const goal = pick(['cabeca', 'ar', 'primeira', 'cobertura', 'dois_poderes', 'defesas', 'rapido', 'poder_gol']); return { ...base, title: GOALS[goal].name, text: '{t} e vença {n}.', fill: { ...base.fill, t: GOALS[goal].text }, goal };
}
export const dailyDone = (day = dayOf()) => store.data.daily.day >= day;
// The day is the one of the match, not the one of the clock when it ends.
export function settleDaily(day: number, note: Diary): boolean { const d = store.data, x = dailyOf(day), ok = note.result === 'win' && (!x.goal || GOALS[x.goal].done(note)); if (!ok || d.daily.day >= day) return ok; d.daily.day = day; d.daily.done++; d.coins += 40; store.write(); return true; }
export function weekly(week = weekOf()) {
  const d = new Dice(week * 40503 + 99), list = [...RIVALS.filter(r => !r.boss)]; for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(d.next() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
  const bosses = RIVALS.filter(r => r.boss); return { week, mod: MODS[week % MODS.length].id, seed: week * 7919 + 5, rivals: [...list.slice(0, 3).sort((a, b) => a.chapter - b.chapter), bosses[Math.floor(d.next() * bosses.length)]].map(r => r.id) };
}
void rivalOf;
