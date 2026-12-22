// PROTOTYPE - NOT FOR PRODUCTION
// Fase 4: a garganta aberta da montanha. Gravidade, ricochete e rodas de feixes.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field, { DOWN, acts } = NP;

  function* run(h) {
    yield 150;
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 7; i++) {
        h.spawn('doll', 60 + i * 50, -15 - Math.abs(i - 3) * 14, { vy: 1.7, drops: { [i % 2 ? 'point' : 'power']: 1 } }, acts.sniper('ember', 'orange', 3, 0.45, 2.3, 58));
      }
      yield 115;
    }
    for (const s of [-1, 1]) {
      h.spawn('bell', F.w / 2 + s * 110, -20, { hp: 620, drops: { power: 6, point: 5 } }, acts.visitor(95, 460, function* (g) {
        for (let t = 0; ; t++) {
          if (g.fair) g.fan('ember', t % 3 ? 'orange' : 'red', g.many(4, 2), -DOWN + g.rng.spread(0.7), 0.9, 2.2, { gy: 0.032, margin: 120 });
          yield g.rest(13);
        }
      }));
    }
    yield 150;
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1;
      h.spawn('lantern', s < 0 ? -15 : F.w + 15, 50 + (i % 5) * 22, { vx: -s * 2.5, vy: 0.2, drops: { [i % 2 ? 'point' : 'power']: 1 } }, acts.bloomer('pearl', 'red', 9, 1.8, 44));
      yield 20;
    }
    yield* h.quiet(260);
    h.spawn('shrine', F.w / 2, -40, { hp: 3000, drops: { power: 16, point: 14, bomb: 1 } }, acts.visitor(115, 840, function* (g) {
      g.also((function* () { while (true) { g.fan('kunai', 'amber', g.many(6, 3), g.aim(), 0.9, 2.6); yield g.rest(52); } })());
      for (let t = 0; ; t++) { g.ring('orb', t % 2 ? 'red' : 'orange', g.many(6, 4), t * 0.16, 1.7); yield g.rest(10); }
    }));
    yield 200;
    for (let i = 0; i < 8; i++) {
      h.spawn('doll', i % 2 ? 50 : F.w - 50, -15, { vy: 1.6, drops: { point: 1, power: 1 } }, acts.sniper('talisman', 'red', 3, 0.4, 2.3, 64));
      yield 34;
    }
    yield* h.quiet(900);
    yield 90;
    yield* h.face(BOSS);
  }

  function* bellows(h) {
    for (let k = 0; ; k++) {
      const a = h.rng.angle(), n = h.many(20);
      for (let i = 0; i < 5; i++) { h.ring('kunai', i % 2 ? 'orange' : 'red', n, a + i * 0.045 * (k % 2 ? 1 : -1), 1.5 + i * 0.3); yield 3; }
      yield h.rest(28);
      h.fan('orb', 'amber', h.many(6, 3), h.aim(), 1, 2.3);
      yield h.rest(18);
      if (k % 2) h.actor.wander(100, 34);
    }
  }

  /** O martelo cai, a bigorna responde: blocos de ferro batem no chão e viram faísca com peso. */
  function* anvil(h) {
    for (let k = 0; ; k++) {
      h.actor.wander(120, 40);
      yield h.rest(40);
      const n = h.pick(2, 3, 3, 4);
      for (let i = 0; i < n; i++) {
        const tx = h.player.x + (i - (n - 1) / 2) * 120 + h.rng.spread(20), a = Math.atan2(F.h - 8 - h.y, tx - h.x);
        const flight = Math.round(Math.hypot(tx - h.x, F.h - 8 - h.y) / 5.2);
        h.w.bullets.fire({
          x: h.x, y: h.y, a, v: 5.2, kind: 'moon', color: 'red', margin: 90,
          plan: [[flight, b => {
            b.dead = true;
            h.w.emit('slam', b.x, b.y);
            const m = h.many(20);
            for (let j = 0; j < m; j++) {
              h.fire('ember', j % 3 ? 'orange' : 'amber', -DOWN + (j / (m - 1) - 0.5) * 2.5, h.rng.range(2.2, 4.1), { x: b.x, y: F.h - 12, gy: 0.034, margin: 130, warm: 12 });
            }
          }]],
        });
        yield 12;
      }
      h.ring('pearl', 'red', h.many(28), h.rng.angle(), 1.6);
      yield h.rest(34);
      h.ring('pearl', 'orange', h.many(28), h.rng.angle(), 1.6);
      yield h.rest(28);
    }
  }

  function* sparks(h) {
    for (let t = 0; ; t++) {
      const n = h.many(4, 3);
      h.ring('rice', 'amber', n, t * 0.21, 2.5);
      h.ring('rice', 'red', n, -t * 0.21, 2.2);
      h.ring('pearl', 'orange', n, t * 0.07, 1.6);
      if (t % 20 === 19) { h.actor.wander(110, 36); h.fan('orb', 'red', h.many(6, 3), h.aim(), 0.8, 2.5); }
      yield h.rest(7);
    }
  }

  /** Roda dos condenados: raios de luz giram e o jogador gira junto, desviando dos cravos. */
  function* wheel(h) {
    h.actor.moveTo(F.w / 2, 150, 40);
    yield 40;
    const spokes = h.pick(4, 5, 6, 7);
    for (let k = 0; ; k++) {
      const s = k % 2 ? -1 : 1, base = h.aim() + TAU / spokes / 2;
      for (let i = 0; i < spokes; i++) {
        h.w.lasers.beam({ x: h.x, y: h.y, a: base + i / spokes * TAU, color: i % 2 ? 'red' : 'orange', width: 12, warn: 70, hold: 330, turn: s * h.pick(0.0036, 0.0045, 0.0052, 0.006), follow: l => { l.x = h.x; l.y = h.y; } });
      }
      yield 60;
      for (let t = 0; t < 9; t++) {
        h.ring('kunai', 'amber', h.many(18), h.rng.angle(), 1.55);
        yield h.rest(19);
        if (t % 3 === 2) h.fan('orb', 'red', h.pick(1, 1, 3, 3), h.aim(), 0.5, 1.9);
        yield h.rest(18);
      }
      yield 30;
    }
  }

  /** Chuva da montanha queimada: tudo sobe antes de cair. */
  function* cinders(h) {
    h.also((function* () {
      yield 90;
      while (true) { h.actor.wander(120, 40); for (let i = 0; i < 3; i++) { h.fan('kunai', 'red', h.many(6, 3), h.aim(), 0.8, 2.1 + i * 0.3); yield 7; } yield h.rest(74); }
    })());
    for (let t = 0; ; t++) {
      for (let i = 0; i < h.pick(2, 3, 4, 5); i++) {
        h.fire(h.rng.next() < 0.2 ? 'orb' : 'ember', h.rng.next() < 0.5 ? 'orange' : 'amber', -DOWN + h.rng.spread(1.15), h.rng.range(1.6, 3.8), { gy: 0.027, margin: 240 });
      }
      h.sound(h.x, h.y);
      yield h.pick(6, 5, 4, 4);
    }
  }

  function* temper(h) {
    for (let k = 0; ; k++) {
      const n = h.many(26);
      for (let i = 0; i < 4; i++) {
        h.ring(i % 2 ? 'ember' : 'talisman', i % 2 ? 'orange' : 'red', n, k * 0.31 + i * 0.12, 2.6, {
          accel: -0.05, vmin: h.speed(0.4), plan: [[46, b => { b.accel = 0.03; b.vmax = h.speed(2.4); b.a += (i % 2 ? 0.5 : -0.5); }]],
        });
        yield h.rest(12);
      }
      h.actor.wander(100, 30);
      yield h.rest(20);
    }
  }

  /** A garganta abre: a espiral acelera o próprio giro, então o desenho nunca se repete. */
  function* throat(h) {
    h.actor.moveTo(F.w / 2, 135, 40);
    yield 40;
    let a = 0, da = 0;
    const arms = h.pick(4, 5, 6, 7);
    for (let t = 0; ; t++) {
      da += 0.0065;
      a += da;
      h.ring(t % 4 ? 'pearl' : 'orb', ['red', 'orange', 'amber'][t % 3], arms, a, 1.75);
      if (t % 32 === 31) h.ring('bubble', 'red', h.many(12), h.rng.angle(), 1.15);
      yield h.pick(6, 5, 4, 4);
    }
  }

  const BOSS = {
    name: 'Enra', title: 'Smith of the Red Forge', mask: 3, theme: 3,
    talk: [
      ['boss', 'HAH! Someone small walks into my mouth and does not even wipe their feet!'],
      ['hero', 'You are forging something for the one at the front of the parade.'],
      ['boss', 'A lock. For the morning. It wants one more heating, and you will do nicely as kindling!'],
    ],
    farewell: [['boss', 'Cracked my best mask! Fine! The lock is up there, above the clouds. Mind the owner.']],
    phases: [
      { hp: 7800, time: 34, run: bellows },
      { spell: 'Ember Sign "Hammer on the Anvil"', hp: 8800, time: 50, run: anvil },
      { hp: 8000, time: 34, run: sparks },
      { spell: 'Iron Sign "Wheel of the Condemned"', hp: 9600, time: 55, run: wheel },
      { spell: 'Fire Sign "Rain of the Burnt Mountain"', hp: 9600, time: 52, run: cinders },
      { hp: 8200, time: 34, run: temper },
      { spell: 'Magma Sign "The Throat Opens"', hp: 11500, time: 60, run: throat, gift: 'life' },
    ],
  };

  NP.stages[3] = { name: 'The Open Throat', hour: 'The Hour of the Ox', scene: 3, theme: 3, boss: BOSS, run };
})(globalThis.NP);
