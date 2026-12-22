// PROTOTYPE - NOT FOR PRODUCTION
// Quem apanha: inimigos do cortejo e chefes. Chefe = lista de fases (ataques soltos e cartões de feitiço).
(function (NP) {
  'use strict';
  const { clamp, easeOut, lerp } = NP.math;
  const F = NP.config.field, S = NP.config.score;

  /** Base com deslize suave até um ponto. */
  class Mover {
    constructor(x, y) {
      this.x = this.px = x; this.y = this.py = y; this.vx = 0; this.vy = 0; this.age = 0; this.flash = 0; this.glide = null;
    }
    /** Desliza até (x, y) em n quadros. */
    moveTo(x, y, n) { this.glide = { x0: this.x, y0: this.y, x, y, n, t: 0 }; }
    slide() {
      this.age++;
      if (this.flash > 0) this.flash--;
      const g = this.glide;
      if (!g) { this.x += this.vx; this.y += this.vy; return; }
      const k = easeOut(++g.t / g.n);
      this.x = lerp(g.x0, g.x, k); this.y = lerp(g.y0, g.y, k);
      if (g.t >= g.n) this.glide = null;
    }
  }

  NP.Enemy = class Enemy extends Mover {
    constructor(world, kind, x, y, opt) {
      super(x, y);
      const K = NP.config.enemies[kind];
      this.world = world; this.kind = kind; this.look = K; this.r = K.r;
      this.hp = this.hpMax = (opt.hp || K.hp) * (0.75 + 0.25 * world.rank.hp) * (0.8 + 0.12 * world.stage);
      this.drops = opt.drops || { point: 1 };
      this.scope = new NP.Scope(world.scope);
      this.phase = world.rng.angle();
      this.dead = false;
    }

    step() {
      this.slide();
      const m = 70;
      if (this.age > 60 && (this.x < -m || this.x > F.w + m || this.y < -m || this.y > F.h + m)) this.leave();
    }

    leave() { this.dead = true; this.scope.end(); }

    get target() { return !this.dead && this.y > -10 && this.x > -14 && this.x < F.w + 14 && this.y < F.h + 10; }

    hurt(n) {
      if (this.dead) return;
      this.hp -= n;
      this.flash = 3;
      if (this.hp > 0) return;
      const w = this.world;
      this.leave();
      w.addScore(S.enemy * w.stage);
      w.emit(this.r > 20 ? 'bigkill' : 'kill', this.x, this.y);
      for (const kind in this.drops) {
        for (let i = 0; i < this.drops[kind]; i++) w.items.drop(kind, this.x, this.y, 6 + this.drops[kind] * 2.4);
      }
      if (this.r > 20) w.bullets.cancel(this.x, this.y, 160);
    }
  };

  /**
   * @typedef {object} Phase
   * @property {string} [spell] nome do cartão; sem ele é um ataque solto
   * @property {number} hp @property {number} time segundos
   * @property {boolean} [survive] não apanha: vence quem dura
   * @property {function(object): Generator} run
   */
  NP.Boss = class Boss extends Mover {
    /** @param {{name: string, title: string, mask: number, phases: Phase[]}} def */
    constructor(world, def) {
      super(F.w / 2, -90);
      this.world = world; this.def = def; this.name = def.name; this.r = 30;
      this.index = -1; this.phase = null; this.hp = 1; this.hpMax = 1; this.time = 0; this.timeMax = 1;
      this.armor = 0; this.scope = null; this.failed = false; this.bonus = 0; this.dead = false; this.rest = 0;
      this.ready = false; // enquanto fala, ninguém bate
      this.power = 0;     // brilho dos olhos, para o desenho
    }

    get target() { return this.ready && !!this.phase && !this.phase.survive && !this.dead; }
    get spell() { return this.phase && this.phase.spell ? this.phase : null; }
    /** Cartões que ainda faltam, contando o atual. */
    get spellsLeft() { return this.def.phases.slice(Math.max(0, this.index)).filter(p => p.spell).length; }

    begin() { this.ready = true; this.rest = 30; }

    step() {
      this.slide();
      this.power += ((this.spell ? 1 : 0.35) - this.power) * 0.05;
      if (!this.ready || this.dead) return;
      if (this.rest > 0) {
        if (--this.rest === 0) this.next();
        return;
      }
      if (this.armor > 0) this.armor--;
      this.time--;
      if (this.time > 0 && this.time <= 600 && this.time % 60 === 0) this.world.emit('tick', this.x, this.y);
      if (this.spell && !this.failed) this.bonus = this.bonusMax * (0.35 + 0.65 * this.time / this.timeMax);
      if (this.time <= 0) this.finish(!!this.phase.survive);
    }

    next() {
      const w = this.world, p = this.phase = this.def.phases[++this.index];
      this.hp = this.hpMax = p.hp * w.rank.hp * NP.config.bossHp;
      this.time = this.timeMax = p.time * 60;
      this.armor = p.spell ? 70 : 20;
      this.failed = false;
      this.bonusMax = this.bonus = S.spell + S.spellStage * (w.stage - 1);
      this.scope = new NP.Scope(w.scope);
      if (p.spell) w.emit('spell', this.x, this.y, p);
      w.scripts.run(this.scope, p.run(new NP.Stagehand(w, this, this.scope)));
    }

    hurt(n) {
      if (!this.target || this.rest > 0) return;
      this.hp -= this.armor > 0 ? n * 0.25 : n;
      this.flash = 2;
      if (this.hp <= 0) this.finish(true);
    }

    /** Fim de uma fase: limpa a tela, paga o cartão e solta itens. */
    finish(won) {
      const w = this.world, p = this.phase;
      this.scope.end();
      w.bullets.cancel();
      w.lasers.clear();
      for (const e of w.enemies) e.leave();
      if (p.spell) {
        const caught = won && !this.failed;
        if (caught) { w.addScore(Math.round(this.bonus / 10) * 10); w.captures++; }
        w.emit('spellend', this.x, this.y, { caught, bonus: caught ? Math.round(this.bonus / 10) * 10 : 0 });
      }
      const last = this.index === this.def.phases.length - 1;
      if (won) {
        for (let i = 0; i < 10; i++) w.items.drop('power', this.x, this.y, 46);
        for (let i = 0; i < 12; i++) w.items.drop('point', this.x, this.y, 60);
        if (p.gift) w.items.drop(p.gift, this.x, this.y);
      }
      w.items.recall();
      if (last) {
        this.dead = true;
        w.emit('bossdown', this.x, this.y);
        return;
      }
      w.emit('break', this.x, this.y);
      this.moveTo(F.w / 2, 105, 50);
      this.rest = p.spell ? 80 : 60;
    }

    /** Passeio curto perto do topo, puxado para o lado do jogador. */
    wander(range = 60, n = 50) {
      const { rng, player } = this.world;
      const pull = clamp((player.x - this.x) * 0.4, -range * 0.6, range * 0.6);
      this.moveTo(clamp(this.x + pull + rng.spread(range * 0.6), 80, F.w - 80), clamp(105 + rng.spread(26), 78, 138), n);
    }
  };
})(globalThis.NP);
