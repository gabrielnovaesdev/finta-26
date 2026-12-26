// A direct line between two browsers. The two codes that open it travel by hand, in any chat, so the game has no server of its own.
// A public STUN server is asked only for the outside address of each machine; the match never goes through it.
const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }], b64 = (u: Uint8Array) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function squeeze(text: string, kind: 'C' | 'R') { const raw = new TextEncoder().encode(text); if (!('CompressionStream' in window)) return `F26${kind}0` + b64(raw); const z = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')); return `F26${kind}1` + b64(new Uint8Array(await new Response(z).arrayBuffer())); }
async function open(code: string, kind: 'C' | 'R'): Promise<string> {
  const m = new RegExp(`F26${kind}([01])([\\w-]{40,8000})`).exec(code); if (!m) throw new Error('code'); const raw = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === '0') return new TextDecoder().decode(raw);
  const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); let n = 0, text = ''; const d = new TextDecoder(); for (;;) { const { done, value } = await r.read(); if (done) return text; n += value.length; if (n > 40000) { void r.cancel(); throw new Error('code'); } text += d.decode(value, { stream: true }); }
}
export class Link {
  private pc = new RTCPeerConnection({ iceServers: ICE }); private quick: RTCDataChannel; private sure: RTCDataChannel; private gone = false; heard = 0;
  onOpen = () => {}; onLost = () => {}; onFast: (t: string) => void = () => {}; onSafe: (t: string) => void = () => {};
  constructor() {
    this.quick = this.pc.createDataChannel('rapido', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); this.sure = this.pc.createDataChannel('certo', { negotiated: true, id: 1 }); let up = 0; const lost = () => { if (!this.gone) { this.gone = true; this.pc.close(); this.onLost(); } };
    for (const c of [this.quick, this.sure]) { c.onopen = () => { if (++up === 2) { this.heard = performance.now(); this.onOpen(); } }; c.onclose = lost; c.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 60000 || this.gone) return; this.heard = performance.now(); try { (c === this.quick ? this.onFast : this.onSafe)(e.data); } catch (x) { console.warn('refused', x); } }; }
    this.pc.onconnectionstatechange = () => { if (this.pc.connectionState === 'failed') lost(); };
  }
  // The addresses of this machine go inside the code, so it waits a little for them.
  private async describe(kind: 'C' | 'R') { if (this.pc.iceGatheringState !== 'complete') await new Promise<void>(ok => { const t = setTimeout(ok, 2500); this.pc.addEventListener('icegatheringstatechange', () => { if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); return squeeze(this.pc.localDescription!.sdp, kind); }
  async invite() { await this.pc.setLocalDescription(await this.pc.createOffer()); return this.describe('C'); }
  async reply(code: string) { await this.pc.setRemoteDescription({ type: 'offer', sdp: await open(code, 'C') }); await this.pc.setLocalDescription(await this.pc.createAnswer()); return this.describe('R'); }
  async accept(code: string) { await this.pc.setRemoteDescription({ type: 'answer', sdp: await open(code, 'R') }); }
  fast(t: string) { if (this.quick.readyState === 'open' && this.quick.bufferedAmount < 60000) this.quick.send(t); }
  safe(t: string) { if (this.sure.readyState === 'open') this.sure.send(t); }
  async lag(): Promise<number> { let ms = 0; (await this.pc.getStats()).forEach(s => { if (s.type === 'candidate-pair' && s.nominated && s.currentRoundTripTime) ms = s.currentRoundTripTime * 1000; }); return Math.round(ms); }
  close() { this.gone = true; this.pc.close(); }
}
