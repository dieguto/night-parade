// PROTOTYPE - NOT FOR PRODUCTION
// Piloto automático: prevê os projéteis alguns quadros à frente e escolhe o passo mais seguro. Mede a dificuldade
// das fases nos testes e joga sozinho nas fotos (?pilot).
(function (NP) {
  'use strict';
  const F = NP.config.field, P = NP.config.player;
  const HORIZON = [3, 7, 12, 18, 26, 36];
  const D = Math.SQRT1_2;
  const WAYS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [D, D], [-D, D], [D, -D], [-D, -D]];

  NP.Pilot = class Pilot {
    /** @param {number} skill 0 a 1: abaixo de 1 reage atrasado */
    constructor(world, skill = 1) {
      this.world = world;
      this.every = Math.round(1 + (1 - skill) * 7);
      this.last = { x: 0, y: 0, shoot: true, focus: true, bomb: false };
    }

    think() {
      const w = this.world;
      if (w.talk) return { x: 0, y: 0, shoot: w.time % 20 < 10, focus: false, bomb: false };
      if (w.time % this.every) return this.last;
      const p = w.player, near = this.around(p);
      const goal = w.boss && w.boss.ready ? w.boss.x : (w.nearestTarget(p.x, p.y) || { x: F.w / 2 }).x;
      let best = null, score = Infinity;
      for (const focus of [true, false]) {
        const v = focus ? P.slow : P.fast;
        for (const [x, y] of WAYS) {
          if (!focus && !x && !y) continue;
          const s = this.risk(p, near, x * v, y * v) + this.taste(p, goal, x * v, y * v);
          if (s < score) { score = s; best = { x, y, shoot: true, focus, bomb: false }; }
        }
      }
      return (this.last = best);
    }

    around(p) {
      const list = [];
      this.world.bullets.pool.each(b => {
        if (Math.abs(b.x - p.x) < 170 && Math.abs(b.y - p.y) < 170) {
          list.push(b.x, b.y, Math.cos(b.a) * b.v + b.dx, Math.sin(b.a) * b.v + b.dy, b.r + P.hit);
        }
      });
      for (const e of this.world.enemies) list.push(e.x, e.y, e.vx, e.vy, e.r);
      const b = this.world.boss;
      if (b) list.push(b.x, b.y, 0, 0, 40);
      return list;
    }

    /** Soma do perigo ao longo do caminho: perto e cedo pesa mais. */
    risk(p, near, vx, vy) {
      let sum = 0;
      for (const t of HORIZON) {
        const walk = Math.min(t, 16);
        const x = Math.min(F.w - 9, Math.max(9, p.x + vx * walk)), y = Math.min(F.h - 14, Math.max(16, p.y + vy * walk));
        const soon = 1 / (1 + t * 0.12);
        for (let i = 0; i < near.length; i += 5) {
          const dx = near[i] + near[i + 2] * t - x, dy = near[i + 1] + near[i + 3] * t - y;
          const gap = Math.sqrt(dx * dx + dy * dy) - near[i + 4];
          if (gap < 0) sum += 900 * soon; else if (gap < 22) sum += 26 * soon / (1 + gap * gap * 0.12);
        }
        for (const l of this.world.lasers.list) {
          let gap = this.world.lasers.distance(l, x, y);
          if (l.type === 'beam' && l.age < l.warn) {
            const c = Math.cos(l.a), s = Math.sin(l.a), along = (x - l.x) * c + (y - l.y) * s;
            gap = along < 0 ? 99 : Math.abs((y - l.y) * c - (x - l.x) * s) - l.width * 0.4;
          }
          if (gap < P.hit + 1.5) sum += 900 * soon; else if (gap < 20) sum += 34 * soon / (1 + gap * 0.3);
        }
      }
      return sum;
    }

    /** Sem perigo, fica embaixo do alvo, na parte de baixo do campo. */
    taste(p, goal, vx, vy) {
      const x = p.x + vx * 6, y = p.y + vy * 6;
      return Math.abs(x - goal) * 0.012 + Math.abs(y - (F.h - 78)) * 0.02 + (x < 40 || x > F.w - 40 ? 0.8 : 0) + (y > F.h - 34 ? 0.8 : 0);
    }
  };
})(globalThis.NP);
