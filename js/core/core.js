// PROTOTYPE - NOT FOR PRODUCTION
// Base comum: o espaço de nomes NP, matemática pequena e o gerador de números com semente.
// Tudo é script clássico de propósito: módulos ES não abrem por file://, e o jogo abre com dois cliques.
(function (root) {
  'use strict';
  const NP = root.NP = root.NP || {};

  const TAU = Math.PI * 2, DEG = Math.PI / 180;

  const M = NP.math = {
    TAU, DEG,
    clamp: (x, a, b) => (x < a ? a : x > b ? b : x),
    lerp: (a, b, t) => a + (b - a) * t,
    /** Aproximação exponencial que não depende da taxa de quadros. */
    damp: (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt),
    smooth(a, b, x) {
      const t = M.clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    easeOut: t => 1 - (1 - t) ** 3,
    /** Menor diferença entre dois ângulos, em (-PI, PI]. */
    turn(from, to) {
      let d = (to - from) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d <= -Math.PI) d += TAU;
      return d;
    },
    /** Quadrado da distância do ponto P ao segmento AB. */
    segment2(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
      const t = l > 0 ? M.clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
      const ex = px - ax - dx * t, ey = py - ay - dy * t;
      return ex * ex + ey * ey;
    },
  };

  /** Mulberry32: pequeno, rápido e repetível. A mesma semente dá sempre a mesma partida. */
  NP.Rng = class Rng {
    constructor(seed = 1) { this.s = seed >>> 0; }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    /** Valor em [-a, a]. */
    spread(a) { return (this.next() * 2 - 1) * a; }
    angle() { return this.next() * TAU; }
    int(n) { return Math.floor(this.next() * n); }
  };
})(globalThis);
