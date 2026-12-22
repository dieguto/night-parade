// PROTOTYPE - NOT FOR PRODUCTION
// node tools/sheet.mjs saida.jpg larguraDeCada colunas altura foto1 foto2 ...
import { pathToFileURL } from 'node:url';
import { withPage } from './browser.mjs';
const [out, w, cols, h, ...files] = process.argv.slice(2);
await withPage({ page: 'tools/sheet.html', query: `w=${w}&f=${files.map(f => encodeURIComponent(pathToFileURL(f).href)).join('|')}`, width: w * cols, height: +h }, async p => { await p.until('window.done'); await p.sleep(100); await p.shot(out); });
