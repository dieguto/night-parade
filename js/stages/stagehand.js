// PROTOTYPE - NOT FOR PRODUCTION
// O contrarregra: o vocabulário com que as fases são escritas (anéis, leques, mira, entrada de inimigos e de chefe).
(function (NP) {
  'use strict';
  const { TAU } = NP.math;
  const F = NP.config.field, R = NP.config.ramp;

  const DOWN = Math.PI / 2;
  NP.stages = [];

  NP.Stagehand = class Stagehand {
    /** @param {object} world @param {object|null} actor de quem saem os projéteis @param {object} scope */
    constructor(world, actor, scope) {
      this.w = world; this.actor = actor; this.scope = scope; this.rng = world.rng;
    }

    get player() { return this.w.player; }
    get x() { return this.actor.x; }
    get y() { return this.actor.y; }

    // --- dificuldade ---
    /** Escolhe pelo nível: fácil, normal, difícil, lunático. */
    pick(e, n, h, l) { return [e, n, h, l][this.w.level]; }
    /** Quantidade escalada, nunca abaixo de `least`. */
    many(n, least = 1) { return Math.max(least, Math.round(n * this.w.rank.count * (1 + (this.w.stage - 1) * R.count))); }
    speed(v) { return v * this.w.rank.speed * (1 + (this.w.stage - 1) * R.speed); }
    rest(n) { return Math.max(1, Math.round(n * this.w.rank.rest)); }

    // --- geometria ---
    aim(x = this.x, y = this.y) { return Math.atan2(this.player.y - y, this.player.x - x); }

    // --- tiro ---
    /** Um projétil saindo do ator (ou de x, y). A velocidade já vem com a dificuldade. */
    fire(kind, color, a, v, more) {
      return this.w.bullets.fire({ x: this.actor ? this.x : 0, y: this.actor ? this.y : 0, kind, color, a, v: this.speed(v), ...more });
    }

    /** Anel de n projéteis; `off` afasta o nascimento do centro. */
    ring(kind, color, n, a, v, { off = 0, x, y, ...more } = {}) {
      const cx = x === undefined ? this.x : x, cy = y === undefined ? this.y : y;
      for (let i = 0; i < n; i++) {
        const b = a + i / n * TAU;
        this.fire(kind, color, b, v, { ...more, x: cx + Math.cos(b) * off, y: cy + Math.sin(b) * off });
      }
      this.sound(cx, cy);
    }

    /** Leque de n projéteis abrindo `spread` radianos em volta de a. */
    fan(kind, color, n, a, spread, v, more = {}) {
      for (let i = 0; i < n; i++) this.fire(kind, color, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), v, more);
      this.sound(more.x || this.x, more.y || this.y);
    }

    sound(x, y) { this.w.emit('fire', x, y); }

    /** Roda outro gerador ao lado deste, no mesmo grupo. */
    also(gen) { this.w.scripts.run(this.scope, gen); }

    // --- inimigos ---
    /** Põe um inimigo em cena. `act(hand, enemy)` é o roteiro dele. */
    spawn(kind, x, y, opt, act) {
      const e = new NP.Enemy(this.w, kind, x, y, opt || {});
      if (opt) { e.vx = opt.vx || 0; e.vy = opt.vy || 0; }
      this.w.enemies.push(e);
      if (act) {
        const hand = new Stagehand(this.w, e, e.scope);
        this.w.scripts.run(e.scope, act(hand, e));
      }
      return e;
    }

    /** O inimigo pode atirar daqui sem ser covardia: dentro da tela, no alto e longe do jogador. */
    get fair() {
      const p = this.player;
      return this.y > 0 && this.y < 300 && this.x > -6 && this.x < F.w + 6 && Math.hypot(p.x - this.x, p.y - this.y) > 70;
    }

    /** Espera a tela esvaziar de inimigos, no máximo n quadros. */
    *quiet(n) { while (n-- > 0 && this.w.enemies.length) yield 1; }

    /** Chefe completo: entra, conversa, luta e cai. */
    *face(def) {
      const w = this.w, boss = w.boss = new NP.Boss(w, def);
      w.emit('arrive', 0, 0, def);
      boss.moveTo(F.w / 2, 110, 110);
      yield 100;
      if (!w.practice && def.talk) {
        w.talk = { lines: def.talk, at: 0, age: 0, held: true };
        while (w.talk) yield 1;
      }
      w.emit('battle', 0, 0, def);
      boss.begin();
      while (!boss.dead) yield 1;
      yield 170;
      if (!w.practice && def.farewell) {
        w.talk = { lines: def.farewell, at: 0, age: 0, held: true };
        while (w.talk) yield 1;
      }
      w.boss = null;
      w.addScore(NP.config.score.clearLife * w.stage);
      w.cleared = true;
      w.emit('clear', 0, 0, def);
    }
  };

  // Roteiros de inimigo comuns a várias fases.
  NP.acts = {
    /** Mira e atira um leque a cada `rest` quadros. */
    sniper: (kind, color, n, spread, v, rest, times = 99) => function* (h) {
      yield 25 + h.rng.int(20);
      while (times-- > 0) {
        if (h.fair) h.fan(kind, color, h.many(n), h.aim(), spread, v);
        yield h.rest(rest);
      }
    },
    /** Anéis girando. */
    bloomer: (kind, color, n, v, rest, twist = 0.2) => function* (h) {
      yield 30;
      for (let a = h.rng.angle(); ; a += twist) {
        if (h.fair) h.ring(kind, color, h.many(n, 5), a, v);
        yield h.rest(rest);
      }
    },
    /** Desce, para, abre fogo e vai embora para cima. */
    visitor: (y, stay, act) => function* (h, e) {
      e.moveTo(e.x, y, 60);
      yield 60;
      h.also(act(h, e));
      yield stay;
      e.vy = -1.3;
      yield 9999;
    },
  };
  NP.DOWN = DOWN;
})(globalThis.NP);
