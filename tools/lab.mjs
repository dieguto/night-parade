// PROTOTYPE - NOT FOR PRODUCTION
// Fotografa a bancada, várias fotos num só navegador: node tools/lab.mjs pasta '{"nome":{"what":"masks"}}' [largura altura]
import { withPage } from './browser.mjs';
const [dir, list, w = 1500, h = 420] = process.argv.slice(2);
await withPage({ page: 'tools/lab.html', width: +w, height: +h }, async p => {
  await p.until('window.done');
  for (const [name, q] of Object.entries(JSON.parse(list))) { await p.eval(`lab(${JSON.stringify(q)})`); await p.shot(`${dir}/${name}.jpg`); }
  console.log(p.logs.join('\n'));
});
