// PROTOTYPE - NOT FOR PRODUCTION
// Liga tudo: carga, laço de passo fixo, telas e o que fica salvo no navegador.
(function (NP) {
  'use strict';
  const STEP = 1000 / 60, KEY = 'night-parade';
  const query = new URLSearchParams(location.search), $ = s => document.querySelector(s);

  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* navegação privada: joga sem salvar */ } };
  saved.best = saved.best || [0, 0, 0, 0];
  const settings = saved.settings = { music: 0.7, sound: 0.8, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, detail: 2, ...saved.settings };

  function boot() {
    const canvas = $('#view');
    let R;
    try { R = new NP.Renderer(canvas); } catch (err) { document.body.dataset.boot = /webgl2/.test(err.message) ? 'nogl' : 'broke'; $('#cause').textContent = err.message; return; }
    const input = new NP.Input(canvas), audio = new NP.Audio(), hud = new NP.Hud($('#hud'));
    const game = NP.game = { state: 'title', world: null, R, hud, audio, pilot: null, speed: 1 };

    const actions = {
      settings,
      best: i => saved.best[i],
      sound: n => { audio.wake(); audio.hit(n); },
      apply() {
        audio.set('music', settings.music); audio.set('sound', settings.sound);
        R.fx.quiet = settings.calm; R.maxQuality = [0.4, 0.6, 0.8][settings.detail]; R.quality = Math.min(R.quality, R.maxQuality);
        save();
      },
      start(level, stage, practice) {
        game.world = new NP.World({ difficulty: level, stage, practice, seed: (Date.now() & 0xffffff) | 1 });
        if (game.wantPilot) game.pilot = new NP.Pilot(game.world, 1);
        hud.reset(); play();
      },
      resume() { menu.close(); input.flush(); game.state = 'play'; },
      retry() { const w = game.world; actions.start(w.level, w.stage, w.practice); },
      quit() { game.world = null; title(); },
      summary: () => { const w = game.world; return `${w.score.toLocaleString('en-US')} points  ·  ${w.captures} spells captured  ·  ${w.graze.toLocaleString('en-US')} grazes`; },
    };
    const menu = game.menu = new NP.Menu($('#menu'), actions);

    function play() { menu.close(); input.flush(); hud.show(true); game.state = 'play'; document.body.classList.add('playing'); }
    function title() { game.state = 'title'; hud.show(false); document.body.classList.remove('playing'); R.enter(4); R.mood = 0.35; menu.show('title'); audio.play(4, 'title'); }
    function pause() { if (game.state === 'play') { game.state = 'pause'; input.flush(); menu.show('pause'); audio.hit('back'); } }

    /** Quem ouve os acontecimentos do mundo. */
    function listen(w) {
      for (const e of w.events) {
        if (e.type === 'stage') { R.enter(e.data.scene); audio.play(e.data.theme, 'road'); }
        if (e.type === 'arrive') audio.hush(1.6);
        if (e.type === 'battle') audio.play(e.data.theme, 'boss');
        if (e.type === 'clear') audio.hush(2);
        R.react(e); audio.react(e); hud.react(e, w);
      }
      w.events.length = 0;
    }

    function record(w) { if (!w.practice && w.score > saved.best[w.level]) { saved.best[w.level] = w.score; save(); } }

    /** Um passo de 1/60 s. */
    function step() {
      const w = game.world;
      if (game.state === 'play') {
        w.step(game.pilot ? game.pilot.think() : input.frame());
        listen(w);
        if (w.over && ++game.after > 70) { record(w); game.state = 'over'; input.flush(); menu.show('over'); } else if (w.cleared && ++game.after > 190) advance(w);
        if (!w.over && !w.cleared) game.after = 0;
      }
      if (game.state !== 'pause') R.animate(w, !!w);
      if (w && game.state === 'play') hud.update(w, saved.best[w.level], input.mode === 'touch');
    }

    function advance(w) {
      game.after = 0;
      if (w.stage < NP.stages.length && !w.practice) { w.enter(w.stage + 1); listen(w); return; }
      w.won = true; record(w);
      game.state = 'over'; input.flush(); menu.show('won'); audio.play(4, 'title');
    }
    game.step = step;

    let last = 0, debt = 0, mean = STEP, since = 0, part = 1;
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(100, now - last || STEP);
      last = now;
      game.frame = mean = mean * 0.95 + dt * 0.05;
      if (dt < 60 && !document.hidden && ++since > 50) { since = 0; R.tune(mean); }
      input.poll();
      if (menu.open) menu.update(input); else if (input.take('pause')) pause();
      if (Math.abs(dt - STEP) < 1.5 && game.speed === 1) {
        // Tela de 60 Hz oscila uns décimos de milissegundo: um quadro, um passo, sem repetir nem pular.
        step();
        debt = 0; part = 1;
      } else {
        debt = Math.min(debt + dt * game.speed, STEP * 3 * Math.max(1, game.speed));
        while (debt >= STEP) { debt -= STEP; step(); }
        part = game.speed ? debt / STEP : 1;
      }
      draw();
    }

    function draw() {
      const w = game.world;
      R.draw(w, !!w, game.state === 'play' ? part : 1);
      hud.layout(R.rect);
      input.scale = R.scale / R.dpr;
    }
    game.draw = draw;

    addEventListener('blur', () => { if (!game.pilot) pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && !game.pilot) pause(); });
    for (const t of ['keydown', 'pointerdown', 'touchend']) addEventListener(t, () => audio.wake());
    $('#bomb').addEventListener('pointerdown', e => { e.preventDefault(); input.pressed.add('bomb'); });
    $('#hold').addEventListener('pointerdown', e => { e.preventDefault(); pause(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.dataset.boot = 'lost'; });
    addEventListener('error', e => { document.body.dataset.boot = 'broke'; $('#cause').textContent = e.message; });

    /** Espera os programas compilarem sem travar a página. */
    (function wait() {
      const p = R.progress();
      $('#boot').style.setProperty('--p', p);
      if (p < 1) { setTimeout(wait, 30); return; }
      try {
        R.bake(); actions.apply(); title();
        // Atalho de desenvolvimento: ?stage=3&level=2&pilot
        game.wantPilot = query.has('pilot');
        if (query.has('stage')) actions.start(+(query.get('level') || 1), +query.get('stage'), query.has('pilot'));
        requestAnimationFrame(t => { last = t; loop(t); });
        document.body.dataset.boot = 'gone';
      } catch (err) { console.error(err); document.body.dataset.boot = 'broke'; $('#cause').textContent = err.message.slice(0, 600); }
    })();
  }
  boot();
})(globalThis.NP);
