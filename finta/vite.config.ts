import { defineConfig, type Plugin } from 'vite';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

// The proof runs the real match of today. This plugin serves "Finta 26" untouched under /jogo/ and adds three things to
// its page: the bridge, which reads the match, and the module that draws it in 3D.
const GAME = resolve(import.meta.dirname, '..', 'Finta 26');
const TYPES: Record<string, string> = {
  '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json',
};

function game(): Plugin {
  return {
    name: 'finta-26',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (url.pathname === '/' && url.searchParams.get('fatia') !== '1') {
          url.searchParams.set('fatia', '1');
          res.writeHead(302, { Location: url.pathname + url.search }).end();
          return;
        }
        if (!url.pathname.startsWith('/jogo/')) return next();
        const file = normalize(join(GAME, decodeURIComponent(url.pathname.slice(6))));
        if (!file.startsWith(GAME) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
        createReadStream(file).pipe(res);
      });
      return () => server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.originalUrl ?? '/', 'http://localhost');
        if (url.pathname !== '/') return next();
        const page = readFileSync(join(GAME, 'index.html'), 'utf8')
          .replace(/<head>/i, '<head>\n    <base href="/jogo/">')
          .replace('<script src="app.js"></script>', '<script src="app.js"></script>\n    <script src="/ponte.js"></script>\n    <script type="module" src="/src/main.ts"></script>');
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml(url.pathname, page));
      });
    },
  };
}

export default defineConfig({ appType: 'custom', plugins: [game()], server: { port: 5226, strictPort: true, open: false } });
