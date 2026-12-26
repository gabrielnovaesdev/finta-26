import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
// Offline: after the build, the service worker receives the list of every file of this version. Same files, same version.
const offline = (): Plugin => ({
  name: 'offline', apply: 'build', writeBundle(o) {
    const dir = o.dir!, all = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => relative(dir, join(d.parentPath, d.name)).replaceAll('\\', '/')), sum = createHash('sha256');
    // Only what the game needs: the presentation page and its video stay on the network.
    const files = all.filter(f => !/^sw\.js$|^capa|^trailer|\.map$|sobre/.test(f)).sort(); for (const f of files) sum.update(f).update(readFileSync(join(dir, f)));
    writeFileSync(join(dir, 'sw.js'), readFileSync('tools/sw.js', 'utf8').replace('"VERSAO"', JSON.stringify('finta-' + sum.digest('hex').slice(0, 12))).replace('["ARQUIVOS"]', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));
  },
});
// Development only: the page hands a picture or a clip to a folder outside git.
const keep = (): Plugin => ({ name: 'guardar', apply: 'serve', configureServer(s) { s.middlewares.use('/__guardar', (req, res) => { const name = decodeURIComponent((req.url ?? '').slice(1)); if (req.method !== 'POST' || !/^[\w-]+\.\w+$/.test(name)) { res.statusCode = 400; return res.end(); } const parts: Buffer[] = []; req.on('data', (b: Buffer) => parts.push(b)); req.on('end', () => { mkdirSync('saida', { recursive: true }); writeFileSync('saida/' + name, Buffer.concat(parts)); res.end('ok'); }); }); } });
// Relative addresses: the same build works at the root, in a folder of GitHub Pages and inside an app.
export default defineConfig({ base: './', plugins: [offline(), keep()], server: { port: 5226, strictPort: true, open: false }, build: { target: 'es2022', chunkSizeWarningLimit: 1400, rollupOptions: { input: ['index.html', 'sobre.html'] } } });
