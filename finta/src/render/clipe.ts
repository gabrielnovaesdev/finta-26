// A goal as a short video file: the replay is played once more on the stage while a second canvas records picture and sound.
import type { Stage } from './stage.ts';
import type { Game } from '../game.ts';
import { sound } from '../audio/sound.ts';
const KINDS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
export const canFilm = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
export class Film {
  readonly done: Promise<Blob>; readonly ext: string; private box = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }); private rec: MediaRecorder; private stage: Stage; private game: Game; private finish!: (b: Blob) => void;
  constructor(stage: Stage, game: Game) {
    this.stage = stage; this.game = game; const kind = KINDS.find(k => MediaRecorder.isTypeSupported(k)) ?? ''; this.ext = kind.includes('mp4') ? 'mp4' : 'webm'; this.done = new Promise(ok => { this.finish = ok; });
    const film = this.box.captureStream(60), ear = sound.stream(); if (ear) for (const t of ear.getAudioTracks()) film.addTrack(t);
    const parts: Blob[] = []; this.rec = new MediaRecorder(film, { ...(kind ? { mimeType: kind } : {}), videoBitsPerSecond: 9e6 }); this.rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; this.rec.onstop = () => this.finish(new Blob(parts, { type: kind.split(';')[0] || 'video/webm' }));
    game.refilm(); this.rec.start(200);
  }
  // True while there is still something to film.
  frame(now: number): boolean {
    this.game.frame(now); if (!this.game.replay) { if (this.rec.state !== 'inactive') this.rec.stop(); return false; } const c = this.box.getContext('2d')!, a = this.stage.canvas, k = Math.max(1280 / a.width, 720 / a.height), w = a.width * k, h = a.height * k; c.drawImage(a, (1280 - w) / 2, (720 - h) / 2, w, h); c.drawImage(this.stage.over, (1280 - w) / 2, (720 - h) / 2, w, h);
    const s = this.game.setup, [x, y] = this.game.cutScore; c.fillStyle = '#0a121ed9'; c.fillRect(0, 648, 1280, 72); c.fillStyle = '#69f5da'; c.fillRect(0, 648, 1280, 4); c.font = 'italic 800 38px "Barlow Condensed", sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#f3f6fa'; c.textAlign = 'left'; c.fillText(s.me.name + '  ' + x + ' × ' + y + '  ' + s.foe.name, 36, 688); c.textAlign = 'right'; c.fillStyle = '#ffda69'; c.fillText('FINTA 26', 1244, 688);
    return true;
  }
}
export function save(blob: Blob, name: string) { const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
