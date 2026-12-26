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
  turbo: { name: 'Turbo', time: 300, icon: 'M-13 -9L-2 0L-13 9M-1 -9L10 0L-1 9', hint: 'Você corre 25% mais rápido' },
  anchor: { name: 'Âncora', time: 300, icon: 'M0 -9V13M-5 -4H5M-12 3Q-11 13 0 13Q11 13 12 3M0 -14A2.6 2.6 0 1 0 .1 -14', hint: 'A bola fica pesada até o rival tocar' },
  drill: { name: 'Britadeira', time: 300, icon: 'M-14 -8L-7 11L-1 -2L4 11L8 1L12 11M-14 14H14', hint: 'O chute dá três quiques rasteiros' },
  wind: { name: 'Vento', time: 300, icon: 'M-14 -5H5A4.5 4.5 0 1 0 1 -10M-14 1H11M-14 7H2A4 4 0 1 1 -2 11', hint: 'O vento sopra a bola a seu favor' },
  boomerang: { name: 'Bumerangue', time: 300, icon: 'M-12 9Q-9 -11 12 -11Q-1 -4 -4 11ZM5 3L11 8L5 13M11 8H2', hint: 'O chute vai, volta e vai de novo' },
  mirage: { name: 'Miragem', time: 300, icon: 'M0 -6A6 6 0 1 0 .1 -6M-11 -10A4 4 0 1 0 -10.9 -10M11 2A4 4 0 1 0 11.1 2', hint: 'O chute mostra três bolas, uma é real' },
  thunder: { name: 'Trovão', time: 300, icon: 'M4 -15L-9 2H0L-4 15L10 -3H1Z', hint: 'A bola para no ar e despenca' },
  snake: { name: 'Serpente', time: 300, icon: 'M-14 5Q-10 -10 -5 0T4 0T12 -6L9 -11M12 -6L15 -10', hint: 'O chute faz zigue-zague' },
  magnet: { name: 'Ímã', time: 240, icon: 'M-10 -12V2A10 10 0 0 0 10 2V-12H4V2A4 4 0 0 1 -4 2V-12ZM-10 -6H-4M4 -6H10', hint: 'A bola se aproxima do seu pé' },
  ice: { name: 'Gelo', time: 240, icon: 'M0 -14V14M-12 -7L12 7M12 -7L-12 7M-4 -11L0 -7L4 -11M-4 11L0 7L4 11', hint: 'O chão do rival escorrega' },
  swirl: { name: 'Redemoinho', time: 300, icon: 'M1 0Q5 -5 8 1Q9 9 0 10Q-11 9 -10 -2Q-8 -13 4 -13Q14 -11 14 0', hint: 'A bola some e aparece mais à frente' },
  colossus: { name: 'Colosso', time: 300, icon: 'M-8 14V2L-13 -5M8 14V2L13 -5M-8 2H8M0 -14A4.5 4.5 0 1 0 .1 -14M-8 14H8', hint: 'Você cresce 25%' },
};
export const CLASSIC = ['giant', 'fort', 'elastic', 'drop', 'wall', 'fire', 'jump', 'moon'], ALL_POWERS = Object.keys(POWERS);
// Colours of each power: main light and detail. Drawing only.
export const POWER_TONES: Record<string, [string, string]> = { giant: ['#ffd257', '#fff1bf'], fort: ['#7fb4ff', '#dcebff'], elastic: ['#e6ff59', '#7be04a'], drop: ['#5effb4', '#1f8f6a'], wall: ['#9fd0ff', '#4a6890'], fire: ['#ff7534', '#ffd257'], jump: ['#8affc9', '#e9fff6'], moon: ['#9ebaff', '#e8ecff'],
  turbo: ['#ffe45c', '#ff9d26'], anchor: ['#8fa3bd', '#34445c'], drill: ['#ff9a4a', '#c8d2de'], wind: ['#c9f4ff', '#7fd4ee'], boomerang: ['#ff7ac0', '#ffd257'], mirage: ['#d2aeff', '#7cdbff'], thunder: ['#fff36b', '#8f9dff'], snake: ['#5cf08a', '#ffe45c'], magnet: ['#ff5c6e', '#dfe9f5'], ice: ['#9ff0ff', '#ffffff'], swirl: ['#c08cff', '#8ff0c0'], colossus: ['#ffb05c', '#fff1bf'] };
