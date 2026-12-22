// PROTOTYPE - NOT FOR PRODUCTION
// Faíscas, ondas, fumaça e o que o ar de cada lugar carrega. Lê os acontecimentos do mundo; nunca muda o jogo.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field;
  const K = NP.glowKinds = { disc: 0, shock: 1, circle: 2, heart: 3, streak: 4, smoke: 5, timer: 6, wisp: 7, flare: 8 };

  NP.Particles = class Particles {
    constructor() {
      this.rng = new NP.Rng(99);
      this.pool = new NP.Pool(2600, () => ({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, size: 0, grow: 0, rot: 0, spin: 0, kind: 0, c: null, a: 1, life: 1, age: 0, seed: 0, trail: false }));
      this.waves = [];
      this.shake = 0; this.white = 0; this.flash = 0;
      this.quiet = false; // menos movimento
    }

    add(kind, x, y, c, o = {}) {
      const p = this.pool.take();
      if (!p) return;
      p.kind = kind; p.x = x; p.y = y; p.c = c;
      p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g || 0; p.drag = o.drag || 1; p.size = o.size || 6; p.grow = o.grow || 0;
      p.rot = o.rot || 0; p.spin = o.spin || 0; p.a = o.a === undefined ? 1 : o.a; p.life = o.life || 30; p.age = 0; p.seed = this.rng.next(); p.trail = !!o.trail;
    }

    burst(x, y, c, n, speed, size, life) {
      const { rng } = this;
      for (let i = 0; i < n; i++) {
        const a = rng.angle(), v = speed * rng.range(0.3, 1);
        this.add(K.streak, x, y, c, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.93, size: size * rng.range(0.6, 1.3), life: life * rng.range(0.6, 1.2), trail: true, g: 0.02 });
      }
    }

    wave(x, y, power, speed) { this.waves.push({ x, y, r: 6, power: this.quiet ? power * 0.3 : power, speed, full: power }); if (this.waves.length > 3) this.waves.shift(); }

    /** Traduz um acontecimento do mundo em luz. */
    on(e, tint) {
      const { rng } = this, { x, y } = e;
      switch (e.type) {
        case 'graze': this.add(K.streak, x, y, [1.4, 1.5, 1.9], { vx: rng.spread(2), vy: rng.spread(2), drag: 0.9, size: 5, life: 14, trail: true }); break;
        case 'spark': if (rng.next() < 0.5) this.add(K.streak, x + rng.spread(5), y, [1, 0.7, 0.35], { vx: rng.spread(1.6), vy: rng.range(0.4, 2), drag: 0.92, size: 6, life: 12, trail: true }); break;
        case 'cancel': this.add(K.disc, x, y, e.data.map(v => v * 0.9), { size: 9, grow: 0.5, life: 14, a: 0.8 }); break;
        case 'kill': this.boom(x, y, [1, 0.45, 0.14], 1); break;
        case 'bigkill': this.boom(x, y, [1, 0.5, 0.18], 2.2); this.wave(x, y, 14, 7); this.shake = 6; break;
        case 'item': this.add(K.shock, x, y, [0.8, 0.7, 0.45], { size: 6, grow: 0.9, life: 12, a: 0.5 }); break;
        case 'powerup': case 'extend': this.add(K.shock, x, y, [0.4, 1, 0.6], { size: 8, grow: 2.4, life: 26 }); this.burst(x, y, [0.5, 1.2, 0.8], 16, 3, 7, 30); break;
        case 'hit': this.white = 0.10; this.wave(x, y, 20, 5); break;
        case 'death': this.boom(x, y, [1, 0.12, 0.12], 2.4); this.wave(x, y, 34, 8); this.shake = 14; this.burst(x, y, [1.6, 0.5, 0.4], 50, 6, 10, 46); break;
        case 'bomb': this.wave(x, y - 40, 40, 9); this.white = 0.22; this.shake = 12; this.add(K.flare, x, y - 40, [1.6, 1.3, 0.9], { size: 60, grow: 5, life: 40 }); break;
        case 'spell': this.wave(x, y, 26, 7); this.add(K.shock, x, y, tint, { size: 200, grow: -5.4, life: 34, a: 1.2 }); this.burst(x, y, tint, 30, 5, 9, 40); break;
        case 'break': case 'spellend': this.boom(x, y, tint, 2.4); this.wave(x, y, 28, 8); this.shake = 8; break;
        case 'bossdown':
          this.white = 0.5; this.shake = 22; this.wave(x, y, 60, 7);
          for (let i = 0; i < 5; i++) this.boom(x + rng.spread(40), y + rng.spread(40), tint, 3);
          this.burst(x, y, [1.8, 1.4, 1], 120, 9, 13, 80); this.add(K.flare, x, y, [2, 1.7, 1.3], { size: 120, grow: 3, life: 60 }); break;
        case 'charge': this.add(K.shock, x, y, [0.8, 0.9, 1.2], { size: 40, grow: -1.4, life: 26, a: 0.5 }); break;
        case 'slam': this.boom(x, y, [1, 0.3, 0.05], 2); this.shake = Math.max(this.shake, 7); this.wave(x, y, 16, 7); break;
        case 'thunder': this.flash = 1; break;
        default:
      }
    }

    boom(x, y, c, s) {
      const { rng } = this;
      this.add(K.flare, x, y, c.map(v => v * 1.7), { size: 20 * s, grow: 1.1 * s, life: 15 });
      this.add(K.shock, x, y, c.map(v => v * 1.1), { size: 8 * s, grow: 2.6 * s, life: 20, a: 0.8 });
      this.burst(x, y, c.map(v => v * 1.8), Math.round(12 * s), 2.6 + s, 7, 30);
      for (let i = 0; i < 4 * s; i++) this.add(K.smoke, x + rng.spread(8 * s), y + rng.spread(8 * s), [0.035, 0.03, 0.034], { vx: rng.spread(0.6), vy: rng.spread(0.6) - 0.3, size: 13 * s, grow: 0.35, life: 48, a: 0.42, rot: rng.angle(), spin: rng.spread(0.02) });
    }

    step() {
      this.pool.sweep(p => {
        p.age++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.size = Math.max(0.5, p.size + p.grow); p.rot += p.spin;
        if (p.trail) p.rot = Math.atan2(p.vy, p.vx);
        return p.age < p.life;
      });
      for (const w of this.waves) { w.r += w.speed; w.power *= 0.95; }
      this.waves = this.waves.filter(w => w.power > 0.3);
      this.shake *= 0.87; this.white *= 0.88; this.flash *= 0.90;
    }

    /** O ar do lugar, em toda a tela e atrás de tudo: neve, chuva, brasa ou poeira. Posição é função do tempo. */
    weather(batch, kind, time, spread) {
      const n = { snow: 130, rain: 150, ember: 80, mote: 46 }[kind], w = spread.w, h = F.h * 1.1;
      for (let i = 0; i < n; i++) {
        const a = (i * 0.61803) % 1, b = (i * 0.75487) % 1, z = 0.35 + 0.65 * ((i * 0.569) % 1);
        const wrap = (v, m) => ((v % m) + m) % m;
        if (kind === 'rain') {
          const y = wrap(b * h + time * 1150 * z, h), x = wrap(a * w - time * 210 * z, w) + spread.x;
          batch.push(x, y, 24 * z, Math.PI / 2 + 0.18, 0.5, 0.62, 0.7, 0.26 * z, K.streak, 2);
        } else if (kind === 'snow') {
          const y = wrap(b * h + time * 34 * z, h), x = wrap(a * w + Math.sin(time * 0.6 + i) * 22 + time * 12, w) + spread.x;
          batch.push(x, y, 1.1 + 1.7 * z, 0, 0.6, 0.72, 0.95, 0.42 * z, K.disc, 0);
        } else if (kind === 'ember') {
          const y = h - wrap(b * h + time * 52 * z, h), x = wrap(a * w + Math.sin(time * 1.1 + i * 2) * 26, w) + spread.x;
          batch.push(x, y, 2 + 1.6 * z, 0, 2, 0.5, 0.06, (0.4 + 0.4 * Math.sin(time * 5 + i)) * z, K.disc, 0);
        } else {
          const y = wrap(b * h + time * 9 * z, h), x = wrap(a * w + Math.sin(time * 0.3 + i) * 40, w) + spread.x;
          batch.push(x, y, 2.4 * z, 0, 1, 0.7, 0.42, 0.22 * z * (0.6 + 0.4 * Math.sin(time * 2 + i)), K.disc, 0);
        }
      }
    }

    draw(batch, solid) {
      this.pool.each(p => {
        const smoke = p.kind === K.smoke;
        if (smoke !== solid) return;
        const t = p.age / p.life, a = p.a * (1 - t * t);
        batch.push(p.x, p.y, p.size, p.rot, p.c[0], p.c[1], p.c[2], a, p.kind, p.kind === K.shock ? t * 0.8 : p.seed);
      });
    }

    reset() { this.pool.clear(); this.waves.length = 0; this.shake = this.white = this.flash = 0; }
  };
  NP.Particles.TAU = TAU;
})(globalThis.NP);
