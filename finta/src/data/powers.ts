// Powers as data: name, length in steps and icon. Rules live in sim/powers.ts.
export interface PowerInfo { name: string; time: number; icon: string; hint: string }
export const POWERS: Record<string, PowerInfo> = {
  giant: { name: 'Gol gigante', time: 360, icon: 'M-12 8V-2H12V8M0 -4V-15M-5 -10L0 -15L5 -10', hint: 'O gol do rival cresce' },
  fort: { name: 'Fortaleza', time: 360, icon: 'M0 -14L12 -9V1Q10 9 0 14Q-10 9 -12 1V-9ZM-5 0H5', hint: 'Seu gol encolhe' },
  elastic: { name: 'Bola elástica', time: 480, icon: 'M-14 -10L-3 10L11 -12M3 -10L11 -12L12 -4M-13 14H13', hint: 'A bola quica sem perder força' },
  drop: { name: 'Folha seca', time: 300, icon: 'M-13 4Q0 -24 9 9L1 5M9 9L13 1', hint: 'O chute cai de repente' },
  wall: { name: 'Barreira', time: 420, icon: 'M-13 -10H13V10H-13ZM-13 0H13M0 -10V0M-6 0V10M6 0V10', hint: 'Barreira diante do seu gol' },
  fire: { name: 'Bola de fogo', time: 300, icon: 'M-2 -14Q13 -4 10 6Q0 21 -10 6L-11 -4L-5 1Z', hint: 'O chute sai mais forte' },
  jump: { name: 'Super salto', time: 360, icon: 'M-11 3L0 -8L11 3M-11 12L0 1L11 12M-9 -14H9', hint: 'Você pula mais alto' },
  moon: { name: 'Gravidade lunar', time: 300, icon: 'M4 -13A14 14 0 1 0 13 6Q-5 8 4 -13Z', hint: 'O chute flutua' },
};
export const CLASSIC = Object.keys(POWERS);
