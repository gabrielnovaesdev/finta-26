// Proof that the built game opens without internet: serves a folder, opens it in a browser without a window, closes the server and opens it again.
// node tools/offline.ts [folder]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = process.argv[2] ?? 'dist', TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', glb: 'model/gltf-binary', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain', mp4: 'video/mp4' };
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync); if (!exe) throw new Error('sem navegador');
let sent = 0; const server = createServer((q, r) => { let f = join(root, decodeURIComponent(new URL(q.url!, 'http://x').pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.statusCode = 404; return r.end(); } const b = readFileSync(f), tag = `"${b.length}-${Math.round(statSync(f).mtimeMs)}"`; r.setHeader('etag', tag); if (q.headers['if-none-match'] === tag) { r.statusCode = 304; return r.end(); } sent += b.length; r.setHeader('content-type', TYPES[f.split('.').pop()!] ?? 'application/octet-stream'); r.end(b); });
await new Promise<void>(ok => server.listen(5299, '127.0.0.1', ok));
const home = mkdtempSync(join(tmpdir(), 'finta-')), web = spawn(exe, ['--headless=new', '--mute-audio', '--no-first-run', '--window-size=1280,720', '--remote-debugging-port=9333', '--user-data-dir=' + home, 'about:blank'], { stdio: 'ignore' }), nap = (t: number) => new Promise(r => setTimeout(r, t));
let bad = '';
try {
  let page: any; for (let i = 0; i < 40 && !page; i++) { await nap(250); page = await fetch('http://127.0.0.1:9333/json').then(r => r.json()).then((l: any[]) => l.find(t => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(ok => { ws.onopen = ok; }); let id = 0; const wait = new Map<number, (v: any) => void>(), errors: string[] = [];
  ws.onmessage = e => { const m = JSON.parse(String(e.data)); if (m.id) wait.get(m.id)?.(m.result ?? m); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  const send = (method: string, params = {}) => new Promise<any>(ok => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); }), run = async (expression: string) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await send('Runtime.enable'); await send('Page.enable'); const t0 = performance.now(); await send('Page.navigate', { url: 'http://127.0.0.1:5299/' });
  const ready = async () => { for (let i = 0; i < 80; i++) { if (await run('document.title.startsWith("Finta 26") && !!document.querySelector("button") && document.body.innerText.length > 40')) return true; await nap(250); } return false; };
  console.log('com internet:', await ready(), Math.round(performance.now() - t0) + ' ms', (sent / 1e6).toFixed(2) + ' MB no primeiro carregamento');
  let kept = ''; for (let i = 0; i < 60 && !kept.startsWith('activated'); i++) { await nap(250); kept = await run('navigator.serviceWorker.getRegistration().then(async r => [(r?.active ?? r?.waiting ?? r?.installing)?.state, (await caches.keys()).join(), (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).length))).join()].join(" "))') ?? 'nada'; }
  console.log('guardado:', kept); if (!kept.startsWith('activated')) { bad = 'a guarda falhou'; console.log('recusados:', await run('fetch("sw.js").then(r => r.text()).then(async t => { const l = JSON.parse(t.match(/FILES = (.*?);/)[1]), c = await caches.open("prova"), out = []; await Promise.all(l.map(f => c.add(new Request(f, { cache: "no-cache" })).catch(e => out.push(f + " " + e)))); return out.join("\\n") || "nenhum"; })')); }
  server.closeAllConnections(); await new Promise(ok => server.close(ok)); await send('Page.navigate', { url: 'about:blank' }); await nap(300); await send('Page.navigate', { url: 'http://127.0.0.1:5299/' }); const off = await ready(); console.log('sem servidor:', off, JSON.stringify(await run('document.body.innerText.slice(0, 120)')));
  if (!off) bad = 'não abriu sem internet'; if (errors.length) bad = errors.join('\n'); ws.close();
} catch (e) { bad = String(e); } finally { web.kill(); server.close(); await nap(800); try { rmSync(home, { recursive: true, force: true }); } catch {} }
console.log(bad || 'ok'); process.exit(bad ? 1 : 0);
