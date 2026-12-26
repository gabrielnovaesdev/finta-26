// A browser without a window and with an empty profile, for the checks that need a real page. Closed and erased at the end.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const nap = (t: number) => new Promise(r => setTimeout(r, t));
export interface Page { send(method: string, params?: object): Promise<any>; run(code: string): Promise<any>; until(code: string, seconds?: number): Promise<boolean>; errors: string[] }
export async function browser(port = 9333) {
  const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync); if (!exe) throw new Error('sem navegador');
  const home = mkdtempSync(join(tmpdir(), 'finta-')), web = spawn(exe, ['--headless=new', '--mute-audio', '--no-first-run', '--window-size=1280,720', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--remote-debugging-port=' + port, '--user-data-dir=' + home, 'about:blank'], { stdio: 'ignore' });
  const list = () => fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => []); for (let i = 0; i < 40 && !(await list()).some((t: any) => t.type === 'page'); i++) await nap(250);
  const page = async (url = 'about:blank'): Promise<Page> => {
    const t = await fetch(`http://127.0.0.1:${port}/json/new?` + encodeURIComponent(url), { method: 'PUT' }).then(r => r.json()), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(ok => { ws.onopen = ok; }); let id = 0; const wait = new Map<number, (v: any) => void>(), errors: string[] = [];
    ws.onmessage = e => { const m = JSON.parse(String(e.data)); if (m.id) wait.get(m.id)?.(m.result ?? m); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
    const send = (method: string, params = {}) => new Promise<any>(ok => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); }), run = async (expression: string) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'erro na página'); return r.result?.value; };
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.direto = 1' }); // straight to the menu, without the opening
    return { send, run, errors, until: async (code, seconds = 20) => { for (let i = 0; i < seconds * 4; i++) { if (await run(code).catch(() => false)) return true; await nap(250); } return false; } };
  };
  return { page, close: async () => { web.kill(); await nap(900); try { rmSync(home, { recursive: true, force: true }); } catch {} } };
}
