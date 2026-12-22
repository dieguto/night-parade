// PROTOTYPE - NOT FOR PRODUCTION
// Joga pelo laço de verdade (requestAnimationFrame) com teclas de verdade e mede o custo do quadro.
import { withPage } from './browser.mjs';
const dir = process.argv[2];
await withPage({ page: 'index.html', width: 1920, height: 1080 }, async p => {
  const state = () => p.eval("(()=>{const g=NP.game,w=g.world;return [g.state,g.menu.stack.map(s=>s.name).join('>'),w&&'fase '+w.stage+' t='+w.time+' x='+w.player.x.toFixed(0)+' y='+w.player.y.toFixed(0)+' foco='+w.player.focus+' tiros='+w.shots.pool.size+' bombas='+w.player.bombs].join(' | ')})()");
  const tap = async k => { await p.key(k, true); await p.sleep(60); await p.key(k, false); await p.sleep(150); };
  await p.until("document.body.dataset.boot==='gone'", 60000);
  await tap('ArrowDown'); await tap('ArrowUp'); await tap('KeyZ'); console.log('dificuldade:', await state());
  await tap('KeyZ'); console.log('jogo:', await state());
  await p.key('KeyZ', true); await p.key('ArrowLeft', true); await p.sleep(700); await p.key('ArrowLeft', false); console.log('esquerda:', await state());
  await p.key('ShiftLeft', true); await p.key('ArrowUp', true); await p.sleep(500); await p.key('ArrowUp', false); console.log('foco e sobe:', await state()); await p.key('ShiftLeft', false);
  await tap('KeyX'); console.log('bomba:', await state());
  console.log('passos por segundo no laço real:', await p.eval("(async()=>{const w=NP.game.world,t=w.time,a=performance.now();await new Promise(r=>setTimeout(r,2000));return ((w.time-t)*1000/(performance.now()-a)).toFixed(1)})()"), 'quadro', (await p.eval('NP.game.frame')).toFixed(2), 'ms, paisagem', await p.eval('NP.game.R.quality'));
  await p.key('KeyZ', false); await tap('Escape'); console.log('pausa:', await state()); const a = await p.eval('NP.game.world.time'); await p.sleep(300); console.log('parado na pausa:', a === await p.eval('NP.game.world.time'));
  await tap('KeyZ'); console.log('volta:', await state());
  // vira de fase, perde, continua, vence
  await p.eval("NP.game.world.cleared=true"); await p.sleep(4200); console.log('fase seguinte:', await state());
  await p.eval("(()=>{const w=NP.game.world;w.player.lives=0;w.player.shield=0;w.player.touch()})()"); await p.sleep(2200); console.log('fim:', await state());
  await tap('KeyZ'); console.log('continua:', await state());
  console.log('som:', await p.eval("(()=>{const a=NP.game.audio;return a.ctx.state+' efeitos '+Object.keys(a.fx).length+' música '+(a.song?a.song.theme+' '+a.song.mood+' colcheia '+a.song.at:'nenhuma')})()"));
  console.log('erros jogando:', p.errors.length ? p.errors.join('\n').slice(0, 900) : 'nenhum'); p.errors.length = 0;
  // custo do quadro com a placa esperada, por fase, com 1500 projéteis
  console.log('custo:', await p.eval(`(()=>{const g=NP.game,gl=g.R.G.gl,out=[],px=new Uint8Array(4);for(let s=0;s<5;s++){g.menu.act.start(3,s+1,true);const w=g.world;w.boss=new NP.Boss(w,NP.stages[s].boss);w.boss.y=110;w.boss.scope=new NP.Scope();w.boss.time=1e6;w.boss.timeMax=1e6;w.boss.ready=true;w.boss.phase=NP.stages[s].boss.phases[1];w.events.length=0;g.R.enter(s);const K=Object.keys(NP.config.bullets),C=Object.keys(NP.config.colors);for(let i=0;i<1500;i++)w.bullets.fire({x:Math.random()*420,y:Math.random()*480,a:i,v:0.001,kind:K[i%K.length],color:C[i%C.length]});for(let i=0;i<30;i++)g.R.animate(w,true);g.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();for(let i=0;i<20;i++){g.R.animate(w,true);g.draw();}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);out.push((performance.now()-t)/20);}return out.map(v=>v.toFixed(1)+' ms').join(', ')})()`));
  await p.eval("NP.game.world.stage=5;NP.game.world.boss=null;NP.game.world.practice=false;NP.game.world.cleared=true"); await p.sleep(4500); console.log('vitória:', await state()); await p.shot(dir + '/won.jpg');
  console.log('erros:', p.errors.length ? p.errors.join('\n').slice(0, 1500) : 'nenhum');
});
