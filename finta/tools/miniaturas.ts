// The small pictures of the menus: every piece, every rival and every arena, taken by the game itself and kept as one sheet per category.
// node tools/miniaturas.ts http://localhost:5226/ [part 1..4, or names: clothes,hat]   (with the development server on; the parts can run together)
import { mkdirSync, writeFileSync } from 'node:fs';
import { browser } from './navegador.ts';
const [, , url = 'http://localhost:5226/', part = ''] = process.argv, out = new URL('../public/mini/', import.meta.url), CELL = 128, COLS = 8;
const PARTS = [['build', 'skin', 'tattoo', 'body', 'face', 'gaze', 'brow', 'mouth', 'beard', 'hair'], ['hat', 'eyes', 'clothes'], ['shoes', 'gear', 'back', 'shorts', 'socks', 'party'], ['ball', 'trail', 'goalfx', 'entry', 'rivais', 'arenas']], list = part ? PARTS[+part - 1] ?? part.split(',') : PARTS.flat();
mkdirSync(out, { recursive: true }); const web = await browser(9390 + (Number(part) || 0));
try {
  const p = await web.page(); await p.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 600, deviceScaleFactor: 1, mobile: false }); await p.send('Page.navigate', { url: url + '?qualidade=high' }); if (!await p.until('!!window.Finta && document.querySelectorAll("#ui button").length > 0', 60)) throw new Error('o jogo não abriu');
  await p.run(`Finta.stop(); Finta.store.write = () => {}; Finta.store.data.settings.volume = 0; import('/tools/miniaturas-pagina.ts').then(m => { window.mini = m; }); 1`); await p.until('!!window.mini', 20);
  for (const id of list) { const data = await p.run(`mini.sheet(${JSON.stringify(id)}, ${id === 'rivais' ? 192 : CELL}, ${COLS})`), b = Buffer.from(String(data).split(',')[1], 'base64'); writeFileSync(new URL(id + '.webp', out), b); console.log(id, Math.round(b.length / 1024) + ' KB'); }
  if (p.errors.length) console.log('erros', p.errors.slice(0, 3));
} finally { await web.close(); } process.exit(0);
