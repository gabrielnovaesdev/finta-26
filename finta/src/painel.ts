// Controls of the proof: which drawing, which proportion, which look, and the numbers that decide the stage.
export type View = 'novo' | 'dividir' | 'hoje';
export interface Panel { set(group: string, value: string): void; stats(text: string): void; el: HTMLElement }
const CSS = `
#prova{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:60;display:none;align-items:center;gap:14px;padding:7px 12px;border-radius:12px;background:#0a1224ee;box-shadow:0 0 0 1px #ffffff1c,0 10px 30px #02061799;font:600 13px Outfit,"Segoe UI",sans-serif;color:#c9d6ea;white-space:nowrap;user-select:none}
body:has(#screen-game.active) #prova,body.estudio #prova{display:flex}
#prova .grupo{display:flex;align-items:center;gap:3px}#prova .grupo>span{margin-right:5px;color:#8fa2c2;font-weight:500}
#prova button{all:unset;cursor:pointer;padding:6px 10px;border-radius:8px;color:#c9d6ea}#prova button:hover{background:#ffffff14}#prova button:focus-visible{outline:2px solid #69f5da}
#prova button[aria-pressed=true]{background:#69f5da;color:#06121f}
#prova output{min-width:176px;color:#8fa2c2;font:500 12px ui-monospace,Consolas,monospace}
.canvas-wrapper{position:relative}.canvas-wrapper>canvas.prova{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.canvas-wrapper>#game-canvas{position:relative;z-index:2}.canvas-wrapper>canvas.tresd{z-index:0}.canvas-wrapper>canvas.sobre{z-index:1}
.canvas-wrapper>*:not(canvas){z-index:4}
#divisor{position:absolute;top:0;bottom:0;width:28px;margin-left:-14px;z-index:3;cursor:ew-resize;touch-action:none;display:none}
#divisor::before{content:"";position:absolute;inset:0 13px;background:#fff;box-shadow:0 0 0 1px #0a122480}#divisor::after{content:"HOJE  \\2194  NOVO";position:absolute;top:14px;left:50%;transform:translateX(-50%);padding:4px 9px;border-radius:7px;background:#0a1224e6;color:#fff;font:700 11px Outfit,sans-serif;white-space:pre}
#estudio{position:fixed;inset:0;z-index:50;background:#070c18;display:none}body.estudio #estudio{display:block}#estudio canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}
#estudio p{position:absolute;top:18px;left:0;right:0;margin:0;text-align:center;font:500 14px Outfit,sans-serif;color:#8fa2c2;pointer-events:none}
#prova .so-estudio{display:none}body.estudio #prova .so-estudio{display:flex}body.estudio #prova .so-jogo{display:none}
html.fatia #screen-game.active .game-container{height:calc(100% - 54px)}
@media (max-width:1180px){#prova{flex-wrap:wrap;justify-content:center;white-space:normal;max-width:96vw;gap:6px 12px}#prova .grupo>span{display:none}}
#abre{all:unset;display:none;position:fixed;right:6px;top:33%;z-index:61;width:100px;height:52px;box-sizing:border-box;border-radius:12px;background:#0f1a2e;box-shadow:inset 0 0 0 1px #ffffff24;color:#dbe6f7;font:700 13px Outfit,"Segoe UI",sans-serif;text-align:center;cursor:pointer}
#abre small{display:block;font:500 11px ui-monospace,Consolas,monospace;color:#8fa2c2}#abre:focus-visible{outline:2px solid #69f5da}
/* Small screens: the pitch comes first. The bar opens from a button in the free space above JUMP. */
@media (max-height:520px){
  body:has(#screen-game.active) #abre{display:block}body.estudio #abre{display:none}
  html.fatia #screen-game.active .game-container{height:100%}
  body:has(#screen-game.active):not(.estudio):not(.opcoes) #prova{display:none}
}
`;
const GROUPS: [string, string, string, [string, string][]][] = [
  ['ver', 'Desenho', 'so-jogo', [['novo', 'Novo'], ['dividir', 'Lado a lado'], ['hoje', 'Hoje']]],
  ['acao', 'Ação', 'so-estudio', [['parado', 'Parado'], ['corrida', 'Corrida'], ['pulo', 'Pulo'], ['chute', 'Chute'], ['festa', 'Comemoração'], ['lamento', 'Lamento']]],
  ['ritmo', '', 'so-estudio', [['1', '1×'], ['0.25', '¼×']]],
  ['corpo', 'Proporção', '', [['A', 'A'], ['B', 'B'], ['C', 'C']]],
  ['visual', 'Visual', 'so-jogo', [['craque', 'Craque'], ['deus', 'DEUS']]],
];
export function panel(on: (group: string, value: string) => void): Panel {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = Object.assign(document.createElement('div'), { id: 'prova' }), out = document.createElement('output');
  for (const [id, label, cls, items] of GROUPS) {
    const g = Object.assign(document.createElement('div'), { className: 'grupo ' + cls }); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label || 'Velocidade'); g.dataset.id = id; if (label) g.append(Object.assign(document.createElement('span'), { textContent: label }));
    for (const [v, t] of items) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t }); b.dataset.v = v; b.onclick = () => { b.blur(); on(id, v); }; g.append(b); }
    el.append(g);
  }
  const close = Object.assign(document.createElement('div'), { className: 'grupo' }), b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Ver de perto' }); b.onclick = () => { b.blur(); on('perto', ''); }; close.append(b); el.append(close, out);
  const open = Object.assign(document.createElement('button'), { id: 'abre', type: 'button', textContent: 'OPÇÕES' }), rate = document.createElement('small'); open.append(rate); open.setAttribute('aria-expanded', 'false');
  open.onclick = () => { open.blur(); open.setAttribute('aria-expanded', String(document.body.classList.toggle('opcoes'))); };
  document.body.append(el, open);
  return {
    el, stats: t => { out.textContent = t; rate.textContent = /\d+ qps/.exec(t)?.[0] ?? ''; },
    set(group, value) { if (group === 'perto') { b.textContent = value ? 'Voltar' : 'Ver de perto'; return; } for (const x of el.querySelectorAll<HTMLButtonElement>(`[data-id=${group}] button`)) x.setAttribute('aria-pressed', String(x.dataset.v === value)); },
  };
}
