// PROTOTYPE - NOT FOR PRODUCTION
// A andarilha: movimento, tiro, foco, bomba, raspão e morte com a janela da bomba salvadora.
(function (NP) {
  'use strict';
  const { clamp, damp, turn, TAU } = NP.math;
  const F = NP.config.field, P = NP.config.player, B = NP.config.bomb;

  /** Posição dos companheiros, por quantidade: [solto, com foco]. */
  const RANKS = [
    [],
    [[0, -34, 0, -34]],
    [[-32, 2, -13, -26], [32, 2, 13, -26]],
    [[-34, 6, -18, -20], [34, 6, 18, -20], [0, -34, 0, -34]],
    [[-26, -8, -9, -31], [26, -8, 9, -31], [-44, 10, -22, -16], [44, 10, 22, -16]],
  ];

  NP.Player = class Player {
    constructor(world) {
      this.world = world;
      this.lives = P.startLives - 1; // de reserva
      this.bombs = P.startBombs;
      this.power = 1;
      this.options = Array.from({ length: 4 }, () => ({ x: 0, y: 0, px: 0, py: 0, on: 0 }));
      this.place();
      this.shield = 90;
    }

    place() {
      this.x = this.px = F.w / 2; this.y = this.py = F.h - 60;
      this.vx = 0; this.vy = 0; this.lean = 0;
      this.focus = false; this.focusMix = 0; this.alive = true;
      this.dying = 0; this.down = 0; this.clock = 0; this.bombing = 0; this.shooting = false;
      for (const o of this.options) { o.x = o.px = this.x; o.y = o.py = this.y; }
    }

    get rank() { return Math.min(4, Math.floor(this.power + 1e-6)); }
    get safe() { return this.shield > 0 || this.bombing > 0; }

    gainPower(n) {
      const before = this.rank;
      this.power = Math.min(P.powerMax, Math.round((this.power + n) * 100) / 100);
      if (this.rank > before) this.world.emit('powerup', this.x, this.y);
    }

    gainLife() {
      if (this.lives < P.maxLives) this.lives++; else this.gainBomb();
      this.world.emit('extend', this.x, this.y);
    }

    gainBomb() {
      this.bombs = Math.min(P.maxBombs, this.bombs + 1);
      this.world.emit('powerup', this.x, this.y);
    }

    /** @param {{x: number, y: number, shoot: boolean, focus: boolean, bomb: boolean, tx?: number, ty?: number}} input */
    step(input) {
      if (this.shield > 0) this.shield--;
      if (this.bombing > 0) this.stepBomb();
      if (this.down > 0) {
        if (--this.down === 0) { this.place(); this.shield = P.shield; }
        return;
      }
      if (input.bomb && this.bombs > 0 && !this.bombing && !this.world.talking) this.startBomb();
      if (this.dying > 0) {
        if (--this.dying === 0) this.die();
        return;
      }
      this.move(input);
      this.shooting = input.shoot && !this.world.talking;
      this.clock++;
      if (this.shooting && this.clock % P.volley === 0) this.volley();
    }

    move(input) {
      this.focus = input.focus;
      this.focusMix = damp(this.focusMix, this.focus ? 1 : 0, 0.25, 1);
      const top = this.focus ? P.slow : P.fast;
      let dx = input.x, dy = input.y;
      if (input.tx) { dx = input.tx; dy = input.ty; } // arrasto do dedo: já vem em unidades
      else {
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        dx *= top; dy *= top;
      }
      const x = clamp(this.x + dx, 9, F.w - 9), y = clamp(this.y + dy, 16, F.h - 14);
      this.vx = x - this.x; this.vy = y - this.y;
      this.x = x; this.y = y;
      this.lean = damp(this.lean, clamp(this.vx / P.fast, -1, 1), 0.16, 1);
      const places = RANKS[this.rank];
      this.options.forEach((o, i) => {
        const at = places[i];
        o.on = damp(o.on, at ? 1 : 0, 0.15, 1);
        const m = this.focusMix;
        const ox = at ? at[0] + (at[2] - at[0]) * m : 0, oy = at ? at[1] + (at[3] - at[1]) * m : 0;
        o.x = damp(o.x, this.x + ox, 0.35, 1);
        o.y = damp(o.y, this.y + oy, 0.35, 1);
      });
    }

    volley() {
      const { shots } = this.world;
      shots.add('needle', this.x - 6, this.y - 16, -Math.PI / 2, 15, P.needle);
      shots.add('needle', this.x + 6, this.y - 16, -Math.PI / 2, 15, P.needle);
      for (let i = 0; i < this.rank; i++) {
        const o = this.options[i];
        if (this.focus) shots.add('lance', o.x, o.y - 8, -Math.PI / 2, 17, P.lance);
        else if (this.clock % (P.volley * 2) === 0) {
          const side = Math.sign(o.x - this.x);
          shots.add('seal', o.x, o.y, -Math.PI / 2 + side * 0.35, 9, P.seal * 2);
        }
      }
      this.world.emit('shot', this.x, this.y);
    }

    /** Um projétil encostou. A bomba ainda salva por alguns quadros. */
    touch() {
      if (this.safe || !this.alive || this.dying || this.down) return;
      this.dying = P.deathWindow;
      this.world.emit('hit', this.x, this.y);
    }

    die() {
      const w = this.world;
      w.deaths++;
      w.spellFailed();
      w.emit('death', this.x, this.y);
      w.bullets.cancel(this.x, this.y, 130, false);
      for (let i = 0; i < 7; i++) w.items.drop('power', this.x, Math.min(this.y - 60, F.h - 130), 50);
      this.power = Math.max(1, Math.round((this.power - P.powerLoss) * 100) / 100);
      if (this.lives <= 0) {
        this.alive = false;
        w.over = true;
        w.emit('over', this.x, this.y);
        return;
      }
      this.lives--;
      this.bombs = Math.max(this.bombs, P.startBombs);
      this.down = P.respawn;
    }

    startBomb() {
      this.bombs--;
      this.dying = 0;
      this.bombing = B.long;
      this.shield = B.shield;
      this.world.spellFailed();
      this.world.items.recall();
      this.world.emit('bomb', this.x, this.y);
    }

    /** Oito luzes giram para fora, comem projéteis e ferem o que tocam. */
    bombLights() {
      const t = B.long - this.bombing, out = [];
      const reach = 30 + 150 * Math.sin(Math.min(1, t / B.long) * Math.PI * 0.9);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU + t * 0.035;
        out.push({ x: this.x + Math.cos(a) * reach, y: this.y - 40 + Math.sin(a) * reach, hue: i / 8 });
      }
      return out;
    }

    stepBomb() {
      const w = this.world, t = B.long - this.bombing;
      this.bombing--;
      if (t % 3) return;
      w.bullets.cancel(this.x, this.y, 70);
      for (const l of this.bombLights()) {
        w.bullets.cancel(l.x, l.y, B.radius);
        w.hurtAt(l.x, l.y, B.radius, B.damage);
      }
    }
  };

  /** Tiros do jogador. */
  NP.Shots = class Shots {
    constructor(world) {
      this.world = world;
      this.pool = new NP.Pool(NP.config.limits.shots, () => ({ x: 0, y: 0, px: 0, py: 0, a: 0, v: 0, damage: 0, kind: '', age: 0 }));
    }

    add(kind, x, y, a, v, damage) {
      const s = this.pool.take();
      if (s) Object.assign(s, { kind, x, y, px: x, py: y, a, v, damage, age: 0 });
    }

    step() {
      const w = this.world;
      this.pool.sweep(s => {
        s.age++;
        if (s.kind === 'seal') {
          const t = w.nearestTarget(s.x, s.y);
          if (t) s.a += clamp(turn(s.a, Math.atan2(t.y - s.y, t.x - s.x)), -0.13, 0.13);
        }
        s.x += Math.cos(s.a) * s.v;
        s.y += Math.sin(s.a) * s.v;
        if (s.x < -12 || s.x > F.w + 12 || s.y < -12 || s.y > F.h + 12) return false;
        const hit = w.targetAt(s.x, s.y, 5);
        if (!hit) return true;
        hit.hurt(s.damage);
        w.emit('spark', s.x, s.y);
        return false;
      });
    }
  };
})(globalThis.NP);
