// Writes public/licencas.txt from what is really installed. Run after changing a dependency.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const deps = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies), out = ['Finta 26 usa estes trabalhos de outras pessoas. Obrigado.', ''];
for (const d of deps) { const p = JSON.parse(readFileSync(`node_modules/${d}/package.json`, 'utf8')), f = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].map(n => `node_modules/${d}/${n}`).find(existsSync); if (!f) throw new Error('sem licença: ' + d); out.push('='.repeat(72), `${d} ${p.version} (${p.license})`, '='.repeat(72), '', readFileSync(f, 'utf8').trim(), ''); }
writeFileSync('public/licencas.txt', out.join('\n')); console.log(deps.length, 'licenças');
