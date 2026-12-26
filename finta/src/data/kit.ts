// Colours of the original kit. Numbers are the ones stored in saves and never change meaning.
export interface Look { skin: number; gaze: number; shorts: number; hair: number; hairColor: string; eyes: number; mouth: number; clothes: number; shoes: number; hat: number; body: number; [extra: string]: number | string }
const ink = '#0c142e', white = '#fffdf1', gold = '#f2c55c', halo = '#45ffe1';
export const palette: string[][] = [
        ['#e9eefb','#6c7da4','#273855'],
        ['#ffda27','#008760','#1247be'],['#f9fdff','#62c9ff','#162647'],
        ['#2345bd','#ffffff','#ed3348'],['#dc2046','#08765a','#ffc947'],
        ['#fffdfa','#e93549','#172950'],['#ea242f','#ffbd21','#192764'],
        ['#6cd4ff','#ffffff','#10182c'],['#f7faff','#e53447','#193eae'],
        ['#142e61','#fa414d','#f2f6ff'],['#029765','#99224b','#f2f4df'],['#41162a','#ff6635','#220d20'],['#45318d','#d2aeff','#170e34'],['#101828','#45ffe1','#0f1724'],['#0b0d18','#f2c55c','#05060b']
    ];
export const boots = ['#45516c','#ffc832','#182138','#ff3f9d','#a7ed21','#2874ff','#ff6926','#b1c8dd','#8f5af7','#faf8ef','#ff373b','#ff4d15','#60ebff','#fe6edf','#6effe3','#f2c55c'];
export const tones = ['#f6ad72','#ffdabf','#e9af87','#c88155','#a15f3f','#77442f','#502f27','#34222a','#9baac3','#91dabc','#b2a4f6','#51789b','#31324c'];
export const shortsTone = (n: number, main: string, shorts: string): [string, string] => [
  [shorts, '#17243b', '#eceff7', '#1046ae', '#de2442', '#324761', '#186f65', '#35216e', '#ff9d26', '#161722', '#631b26', '#181f49', '#080d1e', '#07080f'][n],
  [main, white, ink, '#7cdbff', white, '#7795b1', '#66ffc2', '#db92ff', ink, '#ffca56', '#ff6b25', '#84fcff', halo, gold][n]];
export const irisTone = (g: number) => [ink, '#594536', '#497190', '#882e22', '#159864', '#ef9533', '#529be5', '#65e5ff', '#ed5c23', '#ffca40', '#ff4374', '#ac92ff', halo, gold][g] ?? ink;
export const DEUS = { gaze: 13, hat: 13, clothes: 14, shorts: 13, shoes: 15, hair: 19 } as const;
export const BASE: Look = { skin: 0, gaze: 0, shorts: 0, body: 1, hair: 1, hairColor: '#ffd700', eyes: 0, mouth: 1, clothes: 1, shoes: 1, hat: 0 };
// Two colours that stand for a side: a dark shirt answers with its trim.
export function teamColours(look: Look): [string, string] {
  if (look.clothes === 14) return [gold, halo];
  const k = palette[look.clothes] ?? palette[0], light = (h: string) => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const main = k.find(c => light(c) > .24) ?? '#e9f0fa'; return [main, k.find(c => c !== main && light(c) > .24) ?? '#e9f0fa'];
}
