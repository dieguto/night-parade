// PROTOTYPE - NOT FOR PRODUCTION
// Feixes. Retos: avisam com uma linha fina, abrem, ficam e fecham. Curvos: uma cabeça anda e o corpo é o rastro dela.
(function (NP) {
  'use strict';
  const { segment2 } = NP.math;
  const F = NP.config.field;

  NP.Lasers = class Lasers {
    constructor(world) {
      this.world = world;
      this.list = [];
    }

    /** Feixe reto. `follow(laser)` roda a cada quadro e pode mover ou girar. */
    beam({ x, y, a, len = 700, width = 9, warn = 50, hold = 60, fade = 14, color, follow = null, turn = 0 }) {
      const l = {
        type: 'beam', x, y, a, len, width, warn, hold, fade, color: NP.config.colors[color], follow, turn,
        age: 0, open: 0, dead: false, graze: 0,
      };
      this.list.push(l);
      this.world.emit('charge', x, y);
      return l;
    }

    /** Feixe curvo: `steer(laser)` muda `a` e `v` da cabeça. */
    serpent({ x, y, a, v = 3, width = 7, length = 46, color, steer = null, life = 420 }) {
      const l = {
        type: 'serpent', x, y, a, v, width, length, color: NP.config.colors[color], steer, life,
        path: [], age: 0, open: 1, dead: false, graze: 0,
      };
      this.list.push(l);
      return l;
    }

    step() {
      for (const l of this.list) {
        l.age++;
        if (l.graze > 0) l.graze--;
        if (l.type === 'beam') this.stepBeam(l); else this.stepSerpent(l);
      }
      this.list = this.list.filter(l => !l.dead);
    }

    stepBeam(l) {
      l.a += l.turn;
      if (l.follow) l.follow(l);
      const t = l.age - l.warn;
      if (t === 0) this.world.emit('laser', l.x, l.y);
      l.open = t < 0 ? 0 : t < 8 ? t / 8 : t < l.hold ? 1 : 1 - (t - l.hold) / l.fade;
      if (t > l.hold + l.fade) l.dead = true;
    }

    stepSerpent(l) {
      if (l.steer) l.steer(l);
      l.x += Math.cos(l.a) * l.v;
      l.y += Math.sin(l.a) * l.v;
      l.path.push(l.x, l.y);
      if (l.path.length > l.length * 2) l.path.splice(0, 2);
      if (l.age > l.life) l.open -= 0.05;
      if (l.open <= 0) { l.dead = true; return; }
      const m = 60, p = l.path;
      let inside = false;
      for (let i = 0; i < p.length && !inside; i += 2) {
        inside = p[i] > -m && p[i] < F.w + m && p[i + 1] > -m && p[i + 1] < F.h + m;
      }
      if (!inside) l.dead = true;
    }

    /** Distância do ponto ao miolo que machuca (negativa: dentro). Infinito quando o feixe ainda não machuca. */
    distance(l, px, py) {
      if (l.open < 0.6) return Infinity;
      const half = l.width * 0.36;
      if (l.type === 'beam') {
        const x2 = l.x + Math.cos(l.a) * l.len, y2 = l.y + Math.sin(l.a) * l.len;
        return Math.sqrt(segment2(px, py, l.x, l.y, x2, y2)) - half;
      }
      const p = l.path;
      let best = Infinity;
      // As pontas são finas no desenho, então também não machucam.
      for (let i = 6; i + 9 < p.length; i += 4) {
        best = Math.min(best, segment2(px, py, p[i], p[i + 1], p[i + 4], p[i + 5]));
      }
      return Math.sqrt(best) - half;
    }

    clear() {
      for (const l of this.list) this.world.emit('cancel', l.x, l.y, l.color);
      this.list.length = 0;
    }
  };
})(globalThis.NP);
