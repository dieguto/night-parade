// PROTOTYPE - NOT FOR PRODUCTION
// Monta um quadro a partir do mundo: paisagem, figuras, seda, projéteis, luz emprestada, brilho e revelação.
(function (NP) {
  'use strict';
  const { clamp, damp, lerp } = NP.math, F = NP.config.field, FIG = NP.figures;
  const LAYERS = 8; // ordem dos projéteis: maiores embaixo

  NP.Renderer = class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      const G = this.G = new NP.GL(canvas), S = NP.spriteShaders, P = NP.postShaders, screen = NP.glsl.screen;
      this.fx = new NP.Particles();
      this.noise = this.makeNoise();
      this.p = {
        scenes: NP.scenes.map(s => G.program(s.name, screen, s.fs)),
        masks: NP.masks.map(m => G.program(m.name, screen, m.fs)),
        hero: G.program('hero', screen, FIG.HERO),
        troupe: G.program('troupe', screen, FIG.TROUPE),
        relief: G.program('relief', screen, S.RELIEF),
        bullet: G.program('bullet', S.BULLET_VS, S.BULLET_FS),
        actor: G.program('actor', S.BULLET_VS, S.TROUPE_FS),
        glow: G.program('glow', S.BULLET_VS, S.GLOW_FS),
        figure: G.program('figure', S.BULLET_VS, `in vec2 vq; in vec3 vTint; in vec2 vDir; flat in float vCell,vGlow; in float vAlpha; out vec4 o; uniform sampler2D uTex; void main(){ vec4 t=texture(uTex,vec2(vq.x,-vq.y)*.5+.5); o=vec4(t.rgb*vTint,t.a)*vAlpha; }`),
        settle: G.program('settle', screen, P.SETTLE), down: G.program('down', screen, P.DOWN), up: G.program('up', screen, P.UP), reveal: G.program('reveal', screen, P.REVEAL),
      };
      this.ribbons = new NP.Ribbons(G);
      const layout = [4, 4, 2];
      this.batch = { bullets: new NP.Batch(G, layout, 9000), under: new NP.Batch(G, layout, 3000), over: new NP.Batch(G, layout, 5000), air: new NP.Batch(G, layout, 200), actors: new NP.Batch(G, layout, 300), one: new NP.Batch(G, layout, 4) };
      this.heroTex = G.target(256, 256, { mips: true });
      this.maskTex = G.target(640, 640, { mips: true });
      this.light = G.target(160, 160);
      this.buckets = Array.from({ length: LAYERS }, () => []);
      this.quality = 0.62; // fração da tela em que a paisagem é calculada
      this.maxQuality = 0.8;
      this.time = 0; this.move = 0; this.sway = 0; this.spell = 0; this.dim = 0; this.mood = 0; this.black = 1; this.eye = 0; this.scene = 0; this.masked = -1; this.enemySpin = 0;
      this.spellTint = [1, 1, 1]; this.portrait = 0;
      this.boost = 1;
    }

    makeNoise() {
      const { gl } = this.G, rng = new NP.Rng(5), n = 256, base = Float32Array.from({ length: n * n }, () => rng.next()), d = new Float32Array(n * n * 4);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d[i * 4] = base[i]; d[i * 4 + 1] = base[((y + 17) & 255) * n + ((x + 37) & 255)]; }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, d);
      this.G.filter(gl.LINEAR, gl.REPEAT);
      return { tex };
    }

    /** Lista plana dos programas, para a tela de carga. */
    get programs() { const { scenes, masks, ...rest } = this.p; return [...Object.values(rest), ...scenes, ...masks]; }

    /** Fração dos programas já compilada, de 0 a 1. */
    progress() { const all = this.programs; return all.filter(p => this.G.ready(p)).length / all.length; }

    /** Assa os atlas. Só depois de tudo compilado. */
    bake() {
      const { G } = this, { gl } = G;
      this.relief = G.target(1024, 1024, { mips: true, format: 'RGBA8' });
      G.blend(null);
      G.into(this.relief, true); G.use(this.p.relief, {}); G.fill();
      gl.bindTexture(gl.TEXTURE_2D, this.relief.tex); gl.generateMipmap(gl.TEXTURE_2D);
      const t = FIG.troupe;
      this.atlas = G.target(t.cols * t.cell, t.rows * t.cell, { mips: true });
      this.bakeTroupe(0);
    }

    /** O cortejo é assado de novo a cada fase, com a luz do lugar. */
    bakeTroupe(scene) {
      const { G } = this, { gl } = G;
      G.blend(null);
      G.into(this.atlas, true);
      G.use(this.p.troupe, { ...this.lights(scene), uPose: [0, 0, 0, 0], uTime: 0, uSpan: 1.25, uPix: 2 / FIG.troupe.cell, uEye: 0, uFlash: 0 });
      G.fill();
      gl.bindTexture(gl.TEXTURE_2D, this.atlas.tex); gl.generateMipmap(gl.TEXTURE_2D);
      this.baked = scene;
    }

    lights(scene, glow = [0, 0, 0]) {
      const S = NP.scenes[scene], k = scene === 4 ? this.mood : 0;
      const warm = (a, b) => a.map((v, i) => lerp(v, b[i], k));
      return { uNoise: this.noise, uKey: warm(S.key, [3.2, 1.7, 0.8]), uKeyDir: [-0.48, 0.62, 0.62], uFill: warm(S.fill, [0.34, 0.24, 0.34]), uSky: warm(S.sky, [1, 0.6, 0.4]), uGlow: glow };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.boost, w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
      if (this.w === w && this.h === h && this.sceneScale === this.quality) return;
      const { G } = this, full = this.w !== w || this.h !== h;
      this.w = this.canvas.width = w; this.h = this.canvas.height = h; this.dpr = dpr;
      G.free(this.back);
      this.back = G.target(Math.max(8, Math.round(w * this.quality)), Math.max(8, Math.round(h * this.quality)), { mips: true });
      this.sceneScale = this.quality;
      if (full) {
        G.free(this.main); this.main = G.target(w, h);
        (this.glows || []).forEach(t => G.free(t));
        this.glows = [];
        for (let i = 0, a = w >> 1, b = h >> 1; i < 6 && a > 4 && b > 4; i++, a >>= 1, b >>= 1) this.glows.push(G.target(a, b));
      }
      this.place();
    }

    /** Retângulo do campo na tela, em pixels do canvas (origem embaixo) e em CSS (origem em cima). */
    place() {
      const { w, h, dpr } = this, tall = w / h < 1.15;
      const s = tall ? Math.min(w / F.w, h * 0.8 / F.h) : h * 0.955 / F.h;
      const fw = F.w * s, fh = F.h * s, x = (w - fw) / 2, top = tall ? Math.max(0, h * 0.1) : (h - fh) / 2;
      this.scale = s;
      this.rect = { x: Math.round(x), y: Math.round(h - top - fh), w: Math.round(fw), h: Math.round(fh), tall, css: { x: x / dpr, y: top / dpr, w: fw / dpr, h: fh / dpr } };
      this.view = [2 * s / w, -2 * s / h, 2 * x / w - 1, 1 - 2 * top / h];
      this.spread = { x: -x / s, w: w / s };
    }

    /** Ajuste automático: mantém 60 quadros mexendo só na paisagem. `ms` é o intervalo médio entre quadros. */
    tune(ms) {
      const q = ms > 19.5 ? this.quality * 0.85 : ms < 17.2 ? this.quality * 1.04 : this.quality;
      const next = clamp(q, 0.28, this.maxQuality);
      if (Math.abs(next - this.quality) > 0.02 || next < this.quality) this.quality = Math.round(next * 100) / 100;
    }

    /** Começo de fase: troca a paisagem e limpa os efeitos. */
    enter(scene) {
      this.scene = scene; this.mood = 0; this.move = scene * 37; this.spell = 0;
      this.fx.reset();
      this.bakeTroupe(scene);
      this.masked = -1;
    }

    /** Passo de 1/60 s do que é só imagem. */
    animate(world, playing) {
      const { fx } = this, boss = world && world.boss;
      this.time += 1 / 60;
      const S = NP.scenes[this.scene];
      const pace = boss ? 0.55 : 1;
      this.pace = damp(this.pace || 1, pace, 0.02, 1);
      this.move += S.speed * this.pace / 60;
      const p = world && world.player;
      this.sway = damp(this.sway, p && playing ? (p.x / F.w - 0.5) * 2 : Math.sin(this.time * 0.17) * 0.6, 0.03, 1);
      this.spell = damp(this.spell, boss && boss.spell && !boss.rest ? 1 : 0, 0.06, 1);
      this.dim = damp(this.dim, playing ? 1 : 0, 0.05, 1);
      this.eye = damp(this.eye, boss ? (world.talk ? 0.25 : boss.power) : 0, 0.08, 1);
      this.portrait = damp(this.portrait, world && world.talk && world.talk.lines[world.talk.at][0] === 'boss' ? 1 : 0, 0.12, 1);
      if (this.scene === 4) {
        const goal = !playing ? 0.35 : world.cleared || (boss && boss.dead) ? 1 : boss && boss.index >= 0 ? 0.06 + 0.72 * (boss.index + 1 - boss.hp / boss.hpMax * 0.9) / boss.def.phases.length : 0;
        this.mood = damp(this.mood, goal, 0.012, 1);
      }
      if (this.scene === 2 && fx.rng.next() < 0.004) fx.flash = Math.max(fx.flash, 0.7);
      if (boss) {
        const M = NP.masks[boss.def.mask];
        this.spellTint = M.circle;
        if (this.masked !== boss.def.mask) { this.ribbons.dress(boss.x, boss.y); this.masked = boss.def.mask; }
        this.ribbons.sway(boss.x, boss.y, this.time);
      }
      fx.step();
    }

    react(e) { this.fx.on(e, this.spellTint); }

    // ------------------------------------------------------------ quadro
    /** @param {number} part fração do passo de jogo já vivida, de 0 a 1 */
    draw(world, playing, part = 1) {
      this.part = part;
      this.resize();
      const { G, fx } = this, { gl } = G;
      gl.disable(gl.SCISSOR_TEST);
      G.blend(null);
      this.drawScene();
      if (!playing) G.into(this.light, true);
      if (playing) { this.fillBatches(world); this.drawFigures(world); this.drawLight(); }
      this.settle(world, playing);
      if (playing) this.drawField(world);
      this.bloom();
      this.reveal(world, playing, fx);
    }

    /** Posição desenhada: entre o passo anterior e o atual. */
    at(o) { const k = this.part; return [o.px + (o.x - o.px) * k, o.py + (o.y - o.py) * k]; }

    drawScene() {
      const { G } = this, { gl } = G;
      G.into(this.back);
      G.use(this.p.scenes[this.scene], { uNoise: this.noise, uRes: [this.back.w, this.back.h], uTime: this.time % 3600, uMove: this.move, uMood: this.mood, uFlash: this.fx.flash, uSway: this.sway });
      G.fill();
      gl.bindTexture(gl.TEXTURE_2D, this.back.tex); gl.generateMipmap(gl.TEXTURE_2D);
    }

    /** Heroína e máscara são esculpidas a cada quadro em texturas próprias e depois coladas no campo. */
    drawFigures(world) {
      const { G, time } = this, { gl } = G, p = world.player, b = world.boss, L = this.lights(this.scene);
      G.into(this.heroTex, true);
      G.use(this.p.hero, { ...L, uGlow: p.focus ? [0.1, 0.1, 0.14] : [0, 0, 0], uPose: [p.lean * 0.45, 0.30 - p.vy * 0.03, -p.lean * 0.20, p.lean], uTime: time, uSpan: 1.12, uPix: 2 / 256, uEye: 0, uFlash: p.dying ? 1.4 : 0 });
      G.fill();
      gl.bindTexture(gl.TEXTURE_2D, this.heroTex.tex); gl.generateMipmap(gl.TEXTURE_2D);
      if (!b) return;
      const look = clamp((p.x - b.x) / F.w, -1, 1);
      this.look = damp(this.look || 0, look, 0.08, 1);
      G.into(this.maskTex, true);
      const g = this.spellTint.map(v => v * this.spell * 0.12);
      G.use(this.p.masks[b.def.mask], { ...L, uGlow: g, uPose: [this.look * 0.7 + Math.sin(time * 0.8) * 0.10, 0.06 + Math.sin(time * 1.1) * 0.05, Math.sin(time * 0.6) * 0.05 + clamp((b.x - (this.bossX || b.x)) * 0.06, -0.3, 0.3), 0], uTime: time, uSpan: 1.8, uPix: 2 / 640, uEye: this.eye, uFlash: b.flash ? 0.035 : 0 });
      this.bossX = b.x;
      G.fill();
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex.tex); gl.generateMipmap(gl.TEXTURE_2D);
    }

    fillBatches(world) {
      const { batch: B, fx, time } = this, K = NP.glowKinds, p = world.player, b = world.boss, [bx, by] = b ? this.at(b) : [0, 0];
      for (const k in B) B[k].clear();
      this.fillBullets(world);
      fx.weather(B.air, NP.scenes[this.scene].dust, time, this.spread);
      const u = B.under, o = B.over;
      if (b) {
        const t = this.spellTint, bob = Math.sin(time * 2) * 2;
        const big = 62 + 34 * this.spell;
        u.push(bx, by + bob, big * 1.5, 0, t[0], t[1], t[2], 0.08 + 0.10 * this.spell, K.disc, 0);
        u.push(bx, by + bob, big, time * 0.2, t[0], t[1], t[2], 0.5 + 0.6 * this.spell, K.circle, 0);
      }
      fx.draw(u, true);
      for (const e of world.enemies) {
        const [x, y] = this.at(e);
        const wob = Math.sin(e.age * 0.07 + e.phase) * 0.10 - clamp(e.vx * 0.08, -0.3, 0.3), f = e.flash ? 0.6 : 0;
        const glow = e.look.model === 0 || e.look.model === 3 ? [1, 0.36, 0.08] : e.look.model === 1 ? [0.4, 0.5, 1] : [1, 0.6, 0.2];
        u.push(x, y, e.look.size * 2.5, 0, glow[0], glow[1], glow[2], 0.20, K.disc, 0);
        B.actors.push(x, y, e.look.size * 1.18, wob, f, f * 0.9, f * 0.7, Math.min(1, e.age / 12), e.look.model, ((e.age * 0.011 + e.phase) % 1 + 1) % 1);
      }
      if (p.bombing) {
        const k = Math.min(1, p.bombing / 40);
        p.bombLights().forEach((l, i) => {
          const c = [0, 1, 2].map(j => 0.7 + 0.6 * Math.cos(l.hue * 6.2832 + j * 2.09));
          o.push(l.x, l.y, 62, time * 2 + i, c[0], c[1], c[2], 0.75 * k, K.flare, l.hue);
          o.push(l.x, l.y, 46, -time * 1.4, c[0], c[1], c[2], 0.8 * k, K.circle, 0);
        });
      }
      if (p.alive && !p.down) {
        p.options.forEach((q, i) => { const [x, y] = this.at(q); if (q.on > 0.05) o.push(x, y + Math.sin(time * 5 + i * 2) * 1.5, 8.5 * q.on, 0, 1, 0.30, 0.10, 0.95, K.wisp, i / 5); });
      }
      fx.draw(o, false);
      if (b && b.spell && b.ready) o.push(bx, by, 74, 0, this.spellTint[0], this.spellTint[1], this.spellTint[2], 0.6, K.timer, b.time / b.timeMax);
      for (const k in B) B[k].upload();
    }

    fillBullets(world) {
      const { bullets: out } = this.batch, { buckets } = this;
      const put = (x, y, s, r, c, a, cell, glow) => out.push(x, y, s, r, c[0], c[1], c[2], a, cell, glow);
      world.items.pool.each(i => { const w = i.kind === 'star' ? 0.8 : 1; const [x, y] = this.at(i); put(x, y, i.look.size, i.kind === 'star' ? i.age * 0.12 : Math.sin(i.age * 0.09) * 0.35, i.look.color, w, i.look.cell, 0.55); });
      world.shots.pool.each(s => {
        const [x, y] = this.at(s), a = 0.30; // discretos: o olho precisa achar os tiros inimigos primeiro
        if (s.kind === 'needle') put(x, y, 15, s.a, [1, 0.42, 0.2], a, 15, 0.55);
        else if (s.kind === 'lance') put(x, y, 17, s.a, [0.35, 0.5, 1], a, 15, 0.6);
        else put(x, y, 7.5, s.a, [1, 0.10, 0.12], a, 7, 0.5);
      });
      this.shotsEnd = out.n;
      for (const l of buckets) l.length = 0;
      world.bullets.pool.each(b => buckets[b.kind.layer].push(b));
      for (const l of buckets) {
        for (const b of l) {
          const t = Math.min(1, b.age / 9), s = b.size * (1 + (1 - t) * 1.1);
          put(b.px + (b.x - b.px) * this.part, b.py + (b.y - b.py) * this.part, s, b.face, b.color, 0.25 + 0.75 * t, b.kind.cell, b.glow);
        }
      }
    }

    /** Os projéteis desenhados como borrões num quadro minúsculo: é a luz que eles jogam no mundo. */
    drawLight() {
      const { G, batch: B } = this;
      G.into(this.light, true);
      G.blend('add');
      const data = B.bullets.data, n = B.bullets.n;
      // Reaproveita o lote com tamanho maior só nesta passada.
      const v = this.view, big = 5;
      G.use(this.p.bullet, { uView: v, uRelief: this.relief, uSoft: 0.10, uKey: [0, 0, 0], uSky: [0, 0, 0] });
      for (let i = this.shotsEnd; i < n; i++) data[i * 10 + 2] *= big;
      B.bullets.upload(); B.bullets.draw();
      for (let i = this.shotsEnd; i < n; i++) data[i * 10 + 2] /= big;
      B.bullets.upload();
      G.blend(null);
    }

    settle(world, playing) {
      const { G, rect: r } = this, b = world && world.boss;
      const at = b ? [b.x / F.w, 1 - b.y / F.h] : [0.5, 0.75];
      G.into(this.main);
      G.use(this.p.settle, { uNoise: this.noise, uScene: this.back, uLight: this.light, uField: playing ? [r.x, r.y, r.x + r.w, r.y + r.h] : [-9, -9, this.w + 9, this.h + 9], uRes: [this.w, this.h], uSpellTint: this.spellTint, uSpell: playing ? this.spell : 0, uTime: this.time, uDim: this.dim, uBoss: at, uBlack: 0 });
      G.fill();
    }

    drawField(world) {
      const { G, batch: B, rect: r, view, time } = this, { gl } = G, L = this.lights(this.scene), p = world.player, b = world.boss, K = NP.glowKinds, [hx, hy] = this.at(p), [bx, by] = b ? this.at(b) : [0, 0];
      const glow = { uView: view, uTime: time, uNoise: this.noise };
      G.blend('over');
      G.use(this.p.glow, glow); B.air.draw();
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(r.x, r.y, r.w, r.h);
      B.under.draw();
      this.ribbons.clear();
      if (b) {
        const M = NP.masks[b.def.mask];
        this.ribbons.silk(M.silk, b.dead ? Math.max(0, 1 - this.fade()) : 1);
        this.ribbons.draw({ uView: view, uTime: time, uNoise: this.noise, uKey: L.uKey, uFill: L.uFill, uSky: L.uSky, uTrim: M.trim });
        this.stamp(this.maskTex, bx, by - 6 + Math.sin(time * 2) * 2, 88, 0, b.dead ? Math.max(0, 1 - this.fade()) : 1);
      } else this.gone = 0;
      G.use(this.p.actor, { uView: view, uAtlas: this.atlas }); B.actors.draw();
      const bullets = { uView: view, uRelief: this.relief, uSoft: 0, uKey: L.uKey, uSky: L.uSky };
      const all = B.bullets.n;
      B.bullets.n = this.shotsEnd; G.use(this.p.bullet, bullets); B.bullets.draw();
      if (p.alive && !p.down) {
        const blink = p.shield && !p.bombing && Math.floor(p.shield / 4) % 2 ? 0.45 : 1;
        this.stamp(this.heroTex, hx, hy - 1, 33, 0, blink);
      }
      G.use(this.p.glow, glow); B.over.draw();
      this.ribbons.clear();
      for (const l of world.lasers.list) this.ribbons.laser(l);
      this.ribbons.draw({ uView: view, uTime: time, uNoise: this.noise, uKey: L.uKey, uFill: L.uFill, uSky: L.uSky, uTrim: [1, 1, 1] });
      // Projéteis por cima de tudo: nada pode escondê-los.
      const { bullets: q } = B, first = this.shotsEnd;
      q.n = all;
      this.drawFrom(q, first, bullets);
      if (p.alive && !p.down && p.focusMix > 0.02) {
        const one = B.one; one.clear();
        one.push(hx, hy, 13 * (1.5 - 0.5 * p.focusMix), 0, 1, 0.5, 0.5, p.focusMix, K.heart, 0);
        one.upload(); G.use(this.p.glow, glow); one.draw();
      }
      gl.disable(gl.SCISSOR_TEST);
      if (this.portrait > 0.01 && b) this.drawPortrait();
      G.blend(null);
    }

    /** Desenha o lote a partir de uma instância (WebGL2 não tem baseInstance: desloca os ponteiros). */
    drawFrom(q, first, uniforms) {
      const { gl } = this.G, n = q.n - first;
      if (n <= 0) return;
      this.G.use(this.p.bullet, uniforms);
      gl.bindVertexArray(q.vao); gl.bindBuffer(gl.ARRAY_BUFFER, q.vbo);
      const point = base => [[4, 0], [4, 16], [2, 32]].forEach(([size, off], i) => gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, base * 40 + off));
      point(first); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); point(0);
    }

    fade() { this.gone = Math.min(1, (this.gone || 0) + 0.012); return this.gone; }

    stamp(tex, x, y, size, rot, alpha, tint = [1, 1, 1], view = this.view) {
      const { one } = this.batch;
      one.clear(); one.push(x, y, size, rot, tint[0], tint[1], tint[2], alpha, 0, 0); one.upload();
      this.G.use(this.p.figure, { uView: view, uTex: tex }); one.draw();
    }

    /** Na conversa, a máscara vem para perto, ao lado do campo. */
    drawPortrait() {
      const k = this.portrait, tall = this.rect.tall, x = tall ? F.w * 0.72 : F.w * 0.80, y = F.h * 0.44;
      this.stamp(this.maskTex, x + (1 - k) * 60, y, 205, 0, k);
    }

    bloom() {
      const { G, glows } = this;
      G.blend(null);
      let src = this.main;
      glows.forEach((t, i) => { G.into(t); G.use(this.p.down, { uTex: src, uTexel: [1 / src.w, 1 / src.h], uFirst: i ? 0 : 1 }); G.fill(); src = t; });
      G.blend('add');
      for (let i = glows.length - 1; i > 0; i--) { G.into(glows[i - 1]); G.use(this.p.up, { uTex: glows[i], uTexel: [1 / glows[i].w, 1 / glows[i].h], uGain: 0.85 }); G.fill(); }
      G.blend(null);
    }

    reveal(world, playing, fx) {
      const { G, rect: r, scale: s } = this, off = [0, 0, 0, 0], shake = fx.quiet ? 0 : fx.shake * s * 0.35;
      const w = i => { const v = fx.waves[i]; return v ? [r.x + v.x * s, r.y + r.h - v.y * s, v.r * s, v.power * s * 0.5] : off; };
      G.into(null, false, this.w, this.h);
      const jolt = shake > 0.3 ? [Math.sin(this.time * 91) * shake, Math.cos(this.time * 77) * shake] : [0, 0];
      const first = w(0);
      G.use(this.p.reveal, { uTex: this.main, uBloom: this.glows[0], uRes: [this.w, this.h], uField: playing ? [r.x, r.y, r.x + r.w, r.y + r.h] : [0, 0, this.w, this.h], uWave0: first, uWave1: w(1), uWave2: w(2), uTime: this.time % 60, uGrain: 1, uWhite: (fx.quiet ? 0.3 : 1) * fx.white, uFringe: playing ? 0 : 0.25, uSat: 1.06 });
      G.fill();
      this.canvas.style.transform = shake > 0.3 ? `translate(${jolt[0] / this.dpr}px, ${jolt[1] / this.dpr}px)` : '';
    }
  };
})(globalThis.NP);
