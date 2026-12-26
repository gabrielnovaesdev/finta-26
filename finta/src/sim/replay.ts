// A whole match in a few hundred bytes: the rules, the seeds and the commands, run-length coded.
import type { Match } from './match.ts';
import type { Side } from './field.ts';

export interface Tape { setup: unknown; runs: number[] } // runs: step count, player command, bot command
export class Recorder {
  readonly tape: Tape;
  constructor(setup: unknown) { this.tape = { setup, runs: [] }; }
  add(player: number, bot: number) { const r = this.tape.runs, n = r.length; if (n && r[n - 2] === player && r[n - 1] === bot) r[n - 3]++; else r.push(1, player, bot); }
}
export function* commands(tape: Tape): Generator<Record<Side, number>> { const r = tape.runs; for (let i = 0; i < r.length; i += 3) for (let k = 0; k < r[i]; k++) yield { player: r[i + 1], bot: r[i + 2] }; }
export function play(tape: Tape, build: (setup: any) => Match) { const m = build(tape.setup); for (const c of commands(tape)) m.step(c); return m; }
