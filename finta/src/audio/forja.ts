// The worker that makes the sounds while the game loads: the picture never waits for them.
import { craft, echo, orders } from './oficina.ts';
const run = async () => { for (const [kind, id, take] of orders()) { const c = kind === 'echo' ? echo(id) : craft(kind, id, take); postMessage({ kind, id, take, ...c }, { transfer: c.r ? [c.l.buffer, c.r.buffer] : [c.l.buffer] }); await new Promise(r => setTimeout(r)); } postMessage(null); close(); };
void run();
