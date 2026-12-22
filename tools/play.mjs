// PROTOTYPE - NOT FOR PRODUCTION
// Fotografa o jogo de verdade, jogado pelo piloto, num só navegador escondido.
// node tools/play.mjs pasta '[{"name":"a","stage":1,"level":1,"until":"w.boss&&w.boss.spell","wait":240}]' [largura altura]
import { withPage } from './browser.mjs';
const [dir, list, w = 1600, h = 900] = process.argv.slice(2);
await withPage({ page: 'index.html', query: 'pilot', width: +w, height: +h }, async p => {
  const t0 = Date.now();
  await p.until("document.body.dataset.boot!=='load'", 60000);
  console.log('carga', Date.now() - t0, 'ms', await p.eval("document.body.dataset.boot+' '+document.querySelector('#cause').textContent"));
  for (const s of JSON.parse(list)) {
    // Avança o mundo sem desenhar até a condição; depois anda `wait` quadros com a imagem.
    const r = await p.eval(`(async()=>{ const g=NP.game; ${s.stage ? `
      g.menu.act.start(${s.level ?? 1},${s.stage},true); g.speed=0; let w=g.world; let n=0;
      while(!(${s.until || 'w.time>600'})&&n++<40000){ w.player.lives=5; w.step(g.pilot.think()); for(const e of w.events) if(e.type==='stage') g.R.enter(e.data.scene); w.events.length=0; }
      for(let i=0;i<${s.wait ?? 200};i++){ w.player.lives=5; g.step(); }` : ''}
      ${s.run || ''}
      for(let i=0;i<3;i++) await new Promise(r=>requestAnimationFrame(r)); await new Promise(r=>setTimeout(r,${s.pause ?? 500}));
      const w2=g.world; return w2?('t='+w2.time+' balas='+w2.bullets.pool.size+' mortes='+w2.deaths+' '+(w2.boss&&w2.boss.phase?w2.boss.phase.spell||'solto':'')):g.state; })()`);
    await p.shot(`${dir}/${s.name}.jpg`);
    console.log(s.name, r);
  }
  console.log(p.logs.slice(0, 12).join('\n').slice(0, 3000));
});
