// Every Portuguese text a person can read, taken from the source. Run it to see what a language still lacks.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../src/', import.meta.url)), SKIP = /estudio|oficina|render\/|lingua|trilha|sound\.ts|temas|feel\.ts|input\.ts|text\.ts/;
const TEXT = /[À-ú]|[A-Za-z,.!?0-9}] [a-zA-Z0-9{×]|^[A-ZÀ-Ú][a-zà-ú]+[!.]?$|^[A-Z]{4,}$/, NOT = /\.ts$|rgba?\(|gradient|\dpx|^M-?\d|cap \{|[=;]$|^(Key|Digit|Arrow|Numpad)|^[a-z.-]+$|^[a-z]+(\.[a-z-]+)+|^#|\bvar\(|x\.x|^\.|sans-serif|italic|^\w+:\d|tabindex|^(Space|Escape|HERO|FINTA 26|Português|English|Español)$|^[A-ZÀ-Ú]{10}|^ÚÃÕÇ/;
export function texts(): string[] {
  const out = new Set<string>(), files = (readdirSync(root, { recursive: true }) as string[]).map(p => p.replaceAll('\\', '/')).filter(p => p.endsWith('.ts') && !SKIP.test(p)).sort();
  for (const p of files) for (const m of readFileSync(root + p, 'utf8').replace(/^\s*(\/\/.*|import .*)$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) { const s = m[1]; if (!TEXT.test(s) || NOT.test(s)) continue; for (const x of s.split('|').length > 3 ? s.split('|') : [s]) { const y = x.replaceAll("\\'", "'"); if (/[A-Za-zÀ-ú]{2}/.test(y)) out.add(y); } }
  return [...out];
}
export const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
if (process.argv[1]?.endsWith('textos.ts')) for (const id of ['en', 'es']) { const d = (await import(`../src/data/lingua/${id}.ts`)).default as Record<string, string>, all = texts(); console.log(id, all.length, 'textos, faltam', all.filter(t => !(t in d))); }
