// The feel of the new physics, in one table the laboratory can change live. Rules.feel = null is the published game, step by step.
// Pixels per step, 60 steps per second.
export interface Feel {
  run: number; accel: number; stop: number; turn: number;          // ground: 7 steps to full speed, 5 to stop
  airAccel: number; airDrag: number; airRun: number;               // air keeps part of the run
  cut: number; heavy: number; heavySteps: number;                  // releasing the jump early, and the price of a long fall
  duel: number; stomp: number;                                     // shoulder to shoulder, and a hop off the rival's head
  low: [number, number]; mid: [number, number]; high: [number, number]; // kick speed by moment of contact: forward, up
  runKick: number; backKick: number; firstTime: number; airKick: number;
  curve: number; spinKick: number; headDrive: number; headJump: number;
}
export const FEEL: Feel = {
  run: 4.8, accel: .69, stop: .96, turn: 1.25, airAccel: .34, airDrag: .05, airRun: .92, cut: .52, heavy: 6.9, heavySteps: 3, duel: .085, stomp: 3.4,
  low: [12.2, 3.4], mid: [10.5, 8.2], high: [7.9, 11.0], runKick: .20, backKick: .12, firstTime: .28, airKick: .10, curve: .0075, spinKick: .42, headDrive: .62, headJump: .5,
};
// What each control of the laboratory means, with its range.
export const KNOBS: [keyof Feel, string, number, number, number][] = [
  ['run', 'Velocidade', 3, 7, .1], ['accel', 'Arranque', .2, 4.8, .05], ['stop', 'Freada', .2, 4.8, .05], ['turn', 'Virada', .2, 9.6, .05], ['airAccel', 'Controle no ar', 0, 2, .02], ['airDrag', 'Freio no ar', 0, 1, .01], ['cut', 'Pulo curto', 0, 1, .02],
  ['heavySteps', 'Peso do pouso', 0, 12, 1], ['duel', 'Disputa de corpo', 0, .3, .005], ['stomp', 'Quique na cabeça', 0, 7, .1], ['runKick', 'Chute correndo', 0, .5, .01], ['firstTime', 'Chute de primeira', 0, .8, .02], ['curve', 'Curva da bola', 0, .03, .0005], ['headDrive', 'Embalo do cabeceio', 0, 1.2, .02], ['headJump', 'Pulo no cabeceio', 0, 1.2, .02],
];
export interface Surface { id: string; name: string; bounce: number; roll: number; grip: number }
export const SURFACES: Record<string, Surface> = {
  quadra: { id: 'quadra', name: 'Quadra', bounce: .68, roll: .97, grip: .20 }, grama: { id: 'grama', name: 'Grama', bounce: .64, roll: .962, grip: .26 }, terra: { id: 'terra', name: 'Terra', bounce: .59, roll: .955, grip: .30 },
  concreto: { id: 'concreto', name: 'Concreto', bounce: .73, roll: .978, grip: .16 }, metal: { id: 'metal', name: 'Metal', bounce: .77, roll: .984, grip: .09 }, areia: { id: 'areia', name: 'Areia', bounce: .52, roll: .935, grip: .36 }, gelo: { id: 'gelo', name: 'Gelo', bounce: .66, roll: .992, grip: .03 },
};
