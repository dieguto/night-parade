// PROTOTYPE - NOT FOR PRODUCTION
// O mundo de uma partida. Avança em passos fixos de 1/60 s e não sabe desenhar nem tocar: só emite acontecimentos,
// que a tela e o som leem. Por isso os testes jogam o jogo inteiro sem navegador.
(function (NP) {
  'use strict';
  const { Bullets } = NP;
  const P = NP.config.player, S = NP.config.score;

  NP.World = class World {
    /** @param {{difficulty?: number, stage?: number, seed?: number, practice?: boolean}} opt */
    constructor(opt = {}) {
      this.level = opt.difficulty === undefined ? 1 : opt.difficulty;
      this.rank = NP.config.difficulties[this.level];
      this.practice = !!opt.practice;
      this.rng = new NP.Rng(opt.seed || 20261222);
      this.events = [];
      this.score = 0; this.graze = 0; this.points = 0; this.deaths = 0; this.captures = 0; this.extends = 0;
      this.over = false; this.won = false;
      this.bullets = new Bullets(this);
      this.lasers = new NP.Lasers(this);
      this.items = new NP.Items(this);
      this.shots = new NP.Shots(this);
      this.player = new NP.Player(this);
      if (this.practice) this.player.power = P.powerMax;
      this.enter(opt.stage || 1);
    }

    get pointValue() { return S.pointBase + this.graze * S.pointPerGraze; }
    get def() { return NP.stages[this.stage - 1]; }

    /** Começa uma fase do cortejo, guardando pontos, vidas e força. */
    enter(stage) {
      this.stage = stage;
      if (this.scope) this.scope.end();
      this.scope = new NP.Scope();
      this.scripts = new NP.Scripts();
      this.enemies = [];
      this.boss = null;
      this.talk = null;
      this.time = 0;
      this.cleared = false;
      this.bullets.pool.clear(); this.lasers.list.length = 0; this.items.pool.clear(); this.shots.pool.clear();
      const hand = new NP.Stagehand(this, null, this.scope);
      this.scripts.run(this.scope, this.def.run(hand));
      this.emit('stage', 0, 0, this.def);
    }

    /** Guarda onde tudo estava: telas acima de 60 Hz desenham entre um passo e outro. */
    remember() {
      const keep = o => { o.px = o.x; o.py = o.y; };
      this.bullets.pool.each(keep); this.shots.pool.each(keep); this.items.pool.each(keep);
      this.enemies.forEach(keep); this.player.options.forEach(keep); keep(this.player);
      if (this.boss) keep(this.boss);
    }

    emit(type, x, y, data) { this.events.push({ type, x, y, data }); }

    addScore(n) {
      this.score += n;
      const at = S.extends[this.extends];
      if (at && this.score >= at) { this.extends++; this.player.gainLife(); }
    }

    get talking() { return !!this.talk; }

    /** Um quadro de jogo. */
    step(input) {
      if (this.over) return;
      this.time++;
      this.remember();
      if (this.talk) this.stepTalk(input);
      this.scripts.step();
      for (const e of this.enemies) e.step();
      this.enemies = this.enemies.filter(e => !e.dead);
      if (this.boss) this.boss.step();
      this.player.step(input);
      this.shots.step();
      this.bullets.step();
      this.lasers.step();
      this.items.step();
      this.collide();
    }

    /** Conversa: tiro passa a linha; segurar pula. */
    stepTalk(input) {
      const t = this.talk;
      t.age++;
      if (input.shoot && !t.held && t.age > 12) this.nextLine();
      else if (input.shoot && t.age > 55) this.nextLine();
      if (this.talk) t.held = input.shoot;
    }

    nextLine() {
      const t = this.talk;
      t.age = 0; t.held = true;
      if (++t.at >= t.lines.length) this.talk = null;
      this.emit('line', 0, 0);
    }

    collide() {
      const p = this.player;
      if (!p.alive || p.down || p.dying) return;
      this.bullets.pool.each(b => {
        if (b.dead || Bullets.harmless(b)) return;
        const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy, hit = b.r + P.hit, near = b.r + P.graze;
        if (d2 > near * near) return;
        if (!b.grazed) { b.grazed = true; this.addGraze(b.x, b.y); }
        if (d2 < hit * hit) p.touch();
      });
      for (const l of this.lasers.list) {
        const d = this.lasers.distance(l, p.x, p.y);
        if (d < P.graze && !l.graze) { l.graze = 8; this.addGraze(p.x, p.y); }
        if (d < P.hit * 0.8) p.touch();
      }
      for (const e of this.enemies) {
        if (e.target && Math.hypot(e.x - p.x, e.y - p.y) < e.r * 0.55) p.touch();
      }
      const b = this.boss;
      if (b && b.ready && !b.dead && Math.hypot(b.x - p.x, b.y - p.y) < b.r * 0.6) p.touch();
    }

    addGraze(x, y) {
      this.graze++;
      this.addScore(S.graze);
      this.emit('graze', x, y);
    }

    spellFailed() { if (this.boss) { this.boss.failed = true; this.boss.bonus = 0; } }

    /** Alvos vivos: o cortejo e o chefe. */
    *targets() {
      for (const e of this.enemies) if (e.target) yield e;
      if (this.boss && this.boss.target) yield this.boss;
    }

    targetAt(x, y, reach) {
      for (const t of this.targets()) {
        const r = t.r + reach, dx = t.x - x, dy = t.y - y;
        if (dx * dx + dy * dy < r * r) return t;
      }
      return null;
    }

    nearestTarget(x, y) {
      let best = null, d = Infinity;
      for (const t of this.targets()) {
        const e = (t.x - x) ** 2 + (t.y - y) ** 2;
        if (e < d) { d = e; best = t; }
      }
      return best;
    }

    hurtAt(x, y, radius, damage) {
      for (const t of this.targets()) {
        if (Math.hypot(t.x - x, t.y - y) < radius + t.r) t.hurt(damage);
      }
    }
  };
})(globalThis.NP);
