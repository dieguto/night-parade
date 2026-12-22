// PROTOTYPE - NOT FOR PRODUCTION
// Projéteis inimigos: movimento polar (rumo e velocidade), aceleração, curva e mudanças marcadas no tempo.
(function (NP) {
  'use strict';
  const { TAU } = NP.math;
  const F = NP.config.field;

  const blank = () => ({
    x: 0, y: 0, px: 0, py: 0, a: 0, v: 0, accel: 0, vmin: 0, vmax: 0, curve: 0, gx: 0, gy: 0, dx: 0, dy: 0,
    kind: null, color: null, r: 0, size: 0, face: 0, spin: 0,
    age: 0, warm: 0, life: 0, margin: 0, grazed: false, dead: false,
    plan: null, planAt: 0, tag: 0, glow: 1,
  });

  /**
   * @typedef {object} Shot  descrição de um projétil
   * @property {number} x @property {number} y
   * @property {number} a rumo em radianos (0 = direita, PI/2 = para baixo)
   * @property {number} v velocidade em unidades por quadro
   * @property {string} kind chave de config.bullets  @property {string} color chave de config.colors
   * @property {number} [accel] @property {number} [vmin] @property {number} [vmax] @property {number} [curve] rad/quadro
   * @property {number} [gx] @property {number} [gy] aceleração em eixos fixos (gravidade, vento)
   * @property {number} [life] quadros até sumir  @property {number} [margin] folga fora do campo
   * @property {Array<[number, function(object, object): void]>} [plan] mudanças: [idade, ação(projétil, mundo)]
   */
  NP.Bullets = class Bullets {
    constructor(world) {
      this.world = world;
      this.pool = new NP.Pool(NP.config.limits.bullets, blank);
    }

    /** @param {Shot} s */
    fire(s) {
      const b = this.pool.take();
      if (!b) return null;
      const K = NP.config.bullets[s.kind], C = NP.config.colors[s.color];
      if (!K || !C) throw new Error(`projétil desconhecido: ${s.kind}/${s.color}`);
      b.x = b.px = s.x; b.y = b.py = s.y; b.a = s.a || 0; b.v = s.v || 0;
      b.accel = s.accel || 0; b.vmin = s.vmin === undefined ? -99 : s.vmin; b.vmax = s.vmax === undefined ? 99 : s.vmax;
      b.curve = s.curve || 0; b.gx = s.gx || 0; b.gy = s.gy || 0; b.dx = 0; b.dy = 0;
      b.kind = K; b.color = C; b.r = K.r * (s.scale || 1); b.size = K.size * (s.scale || 1);
      b.face = b.a; b.spin = K.spin || 0;
      b.age = 0; b.warm = s.warm === undefined ? 9 : s.warm; b.life = s.life || 0; b.margin = s.margin || F.margin;
      b.grazed = false; b.dead = false; b.plan = s.plan || null; b.planAt = 0; b.tag = s.tag || 0; b.glow = s.glow || 1;
      return b;
    }

    step() {
      const w = this.world;
      this.pool.sweep(b => {
        if (b.dead) return false;
        b.age++;
        while (b.plan && b.planAt < b.plan.length && b.age >= b.plan[b.planAt][0]) b.plan[b.planAt++][1](b, w);
        if (b.accel) b.v = Math.min(b.vmax, Math.max(b.vmin, b.v + b.accel));
        b.a += b.curve;
        b.dx += b.gx; b.dy += b.gy;
        const vx = Math.cos(b.a) * b.v + b.dx, vy = Math.sin(b.a) * b.v + b.dy;
        b.x += vx; b.y += vy;
        if (b.spin) b.face += b.spin;
        else if (vx * vx + vy * vy > 0.0004) b.face = Math.atan2(vy, vx);
        if (b.life && b.age >= b.life) return false;
        const m = b.margin;
        return !b.dead && b.x > -m && b.x < F.w + m && b.y > -m && b.y < F.h + m;
      });
    }

    /** Ainda está surgindo: desenha, mas não machuca. */
    static harmless(b) { return b.age < b.warm; }

    /** Desfaz os projéteis dentro de um círculo e troca cada um por poeira de estrela. */
    cancel(x = F.w / 2, y = F.h / 2, radius = 1e4, reward = true) {
      const r2 = radius * radius;
      let n = 0;
      this.pool.each(b => {
        const dx = b.x - x, dy = b.y - y;
        if (b.dead || dx * dx + dy * dy > r2) return;
        b.dead = true;
        n++;
        if (b.x < 0 || b.x > F.w || b.y < 0 || b.y > F.h) return;
        this.world.emit('cancel', b.x, b.y, b.color);
        if (reward) this.world.items.drop('star', b.x, b.y);
      });
      return n;
    }
  };

  NP.Bullets.TAU = TAU;
})(globalThis.NP);
