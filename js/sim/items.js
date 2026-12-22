// PROTOTYPE - NOT FOR PRODUCTION
// Itens: magatama vermelha (força), moeda (pontos), poeira de estrela, vida e bomba. Caem, ou vêm até o jogador.
(function (NP) {
  'use strict';
  const { clamp } = NP.math;
  const F = NP.config.field, P = NP.config.player, S = NP.config.score;

  const KINDS = {
    power: { cell: 13, size: 9, color: [1, 0.05, 0.05] },
    point: { cell: 14, size: 8.5, color: [1, 0.62, 0.16] },
    star:  { cell: 8, size: 5, color: [0.5, 0.75, 1] },
    life:  { cell: 13, size: 14, color: [0.1, 0.9, 0.3] },
    bomb:  { cell: 13, size: 14, color: [0.15, 0.4, 1] },
  };

  NP.Items = class Items {
    constructor(world) {
      this.world = world;
      this.pool = new NP.Pool(NP.config.limits.items, () => ({ x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, kind: '', look: null, age: 0, home: false }));
    }

    drop(kind, x, y, scatter = 0) {
      const i = this.pool.take();
      if (!i) return;
      const { rng } = this.world;
      i.x = clamp(x + rng.spread(scatter), 8, F.w - 8);
      i.y = y + rng.spread(scatter);
      i.px = i.x; i.py = i.y;
      i.vx = 0;
      i.vy = kind === 'star' ? -1.2 : -2.4;
      i.kind = kind; i.look = KINDS[kind]; i.age = 0; i.home = false;
    }

    /** Chama todos para o jogador (linha de coleta, fim de cartão, bomba). */
    recall() { this.pool.each(i => { i.home = true; }); }

    step() {
      const w = this.world, p = w.player;
      const near = p.focus ? P.magnetSlow : P.magnet;
      this.pool.sweep(i => {
        i.age++;
        const dx = p.x - i.x, dy = p.y - i.y, d = Math.hypot(dx, dy) || 1;
        if (p.alive) {
          if (p.y < P.collectLine || d < near || (i.kind === 'star' && i.age > 24)) i.home = true;
          if (d < 13) { this.collect(i); return false; }
        } else i.home = false;
        if (i.home) {
          const v = Math.min(9.5, 4 + i.age * 0.06);
          i.x += dx / d * v; i.y += dy / d * v;
        } else {
          i.vy = Math.min(1.9, i.vy + 0.055);
          i.y += i.vy;
        }
        return i.y < F.h + 20;
      });
    }

    collect(i) {
      const w = this.world, p = w.player;
      if (i.kind === 'power') {
        if (p.power >= P.powerMax) w.addScore(S.pointBase / 2);
        else p.gainPower(P.powerItem);
      } else if (i.kind === 'point') {
        const high = p.y < P.collectLine ? 1 : clamp(1 - (p.y - P.collectLine) / F.h, 0.3, 1);
        w.addScore(Math.round(w.pointValue * high / 10) * 10);
        w.points++;
      } else if (i.kind === 'star') w.addScore(S.star + w.graze);
      else if (i.kind === 'life') p.gainLife();
      else if (i.kind === 'bomb') p.gainBomb();
      w.emit(i.kind === 'star' ? 'star' : 'item', i.x, i.y);
    }
  };
})(globalThis.NP);
