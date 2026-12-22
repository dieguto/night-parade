// PROTOTYPE - NOT FOR PRODUCTION
// Fase 3: o mar em pé. Entram os feixes: retos, em raio e em serpente.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field, { DOWN, acts } = NP;

  function* run(h) {
    yield 150;
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1;
      h.spawn('lantern', s < 0 ? -15 : F.w + 15, 40 + (i % 4) * 28, { vx: -s * 2.2, vy: 0.4, drops: { [i % 2 ? 'point' : 'power']: 1 } }, acts.sniper('drop', 'teal', 3, 0.4, 2.2, 60));
      yield 16;
    }
    yield 80;
    for (let i = 0; i < 3; i++) {
      h.spawn('bell', 80 + i * 130, -20, { hp: 380, drops: { power: 4, point: 4 } }, acts.visitor(80 + (i % 2) * 50, 420, function* (g) {
        yield i * 24;
        for (let t = 0; ; t++) {
          if (g.fair) g.ring('drop', t % 2 ? 'azure' : 'teal', g.many(5, 3), t * 0.19 * (i % 2 ? -1 : 1), 1.9);
          yield g.rest(9);
        }
      }));
    }
    yield 330;
    for (let i = 0; i < 12; i++) {
      h.spawn('doll', 40 + (i * 97) % 340, -15, { vy: 1.9, drops: { power: 1, point: 1 } }, acts.sniper('kunai', 'azure', 5, 0.7, 2.1, 70));
      yield 17;
    }
    yield* h.quiet(240);
    for (const s of [-1, 1]) {
      h.spawn('shrine', F.w / 2 + s * 95, -40, { hp: 1500, drops: { power: 9, point: 9, bomb: s > 0 ? 1 : 0 } }, acts.visitor(105, 800, function* (g) {
        for (let k = 0; ; k++) {
          g.w.lasers.beam({ x: g.x, y: g.y, a: g.aim(), color: 'azure', width: 11, warn: 55, hold: 24 });
          yield g.rest(48);
          g.ring('pearl', 'teal', g.many(20), k * 0.17 * s, 1.55);
          yield g.rest(48);
        }
      }));
    }
    yield* h.quiet(900);
    yield 90;
    yield* h.face(BOSS);
  }

  function* swell(h) {
    for (let t = 0; ; t++) {
      const n = h.many(13, 7);
      h.fan('drop', t % 2 ? 'azure' : 'teal', n, DOWN + Math.sin(t * 0.33) * 0.35, 2.7, 1.9);
      if (t % 5 === 4) { h.actor.wander(80, 40); h.fan('orb', 'blue', h.pick(1, 3, 5, 5), h.aim(), 0.9, 2.2); }
      yield h.rest(17);
    }
  }

  /** A maré leva para longe e puxa de volta: os anéis passam duas vezes. */
  function* undertow(h) {
    h.actor.moveTo(F.w / 2, 165, 50);
    yield 40;
    for (let k = 0; ; k++) {
      const s = k % 2 ? 1 : -1;
      h.ring('drop', k % 2 ? 'teal' : 'azure', h.many(24), k * 0.13, 3.3, {
        accel: -0.034, vmin: -h.speed(1.9), curve: s * 0.0042, margin: 130, life: 420,
      });
      if (k % 4 === 3) h.fan('bubble', 'white', h.pick(2, 3, 4, 5), h.aim(), 1.1, 1.4);
      yield h.rest(28);
    }
  }

  function* whirl(h) {
    for (let k = 0; ; k++) {
      const n = h.many(5, 3);
      h.ring('kunai', 'azure', n, k * 0.17, 2.1, { curve: 0.006 });
      h.ring('kunai', 'violet', n, -k * 0.17, 2.1, { curve: -0.006 });
      if (k % 9 === 8) h.ring('orb', 'teal', h.many(14), h.rng.angle(), 1.35);
      if (k % 24 === 23) h.actor.wander(90, 45);
      yield h.rest(8);
    }
  }

  /** Raios de nove céus: descem em ziguezague e deixam faíscas paradas que depois caem. */
  function* forks(h) {
    h.also((function* () {
      for (let k = 0; ; k++) { h.ring('pearl', 'violet', h.many(22), k * 0.2, 1.3); yield h.rest(58); }
    })());
    for (let k = 0; ; k++) {
      const n = h.pick(2, 3, 4, 5);
      for (let i = 0; i < n; i++) {
        const goal = i === 0 ? h.aim() : DOWN + (i / (n - 1) - 0.5) * 2 + h.rng.spread(0.3);
        let side = i % 2 ? 1 : -1;
        h.w.lasers.serpent({
          x: h.x, y: h.y, a: goal, v: h.speed(4.6), width: 8, length: 34, color: i ? 'azure' : 'violet',
          steer: l => {
            if (l.age % 11 === 1) { side = -side; l.a = goal + side * h.rng.range(0.35, 0.95); }
            if (l.age % h.pick(16, 11, 8, 6) === 0 && l.y < F.h - 90) {
              h.fire('star', 'violet', DOWN + h.rng.spread(0.7), 0, { x: l.x, y: l.y, warm: 20, plan: [[50, b => { b.accel = 0.02; b.vmax = h.speed(1.7); }]] });
            }
          },
        });
      }
      h.w.emit('thunder', h.x, h.y);
      yield h.rest(66);
      h.actor.wander(100, 40);
      yield h.rest(26);
    }
  }

  function* scales(h) {
    for (let k = 0; ; k++) {
      for (let i = 0; i < 3; i++) {
        h.ring('petal', ['teal', 'green', 'azure'][i], h.many(15), k * 0.4 + i * 0.07, 1.5 + i * 0.3);
        yield h.rest(8);
      }
      h.fan('kunai', 'white', h.many(7, 3), h.aim(), 0.5, 2.7);
      yield h.rest(28);
      if (k % 2) h.actor.wander(100, 36);
    }
  }

  /** Seis serpentes ondulam pelo campo enquanto as escamas caem entre elas. */
  function* coils(h) {
    h.also((function* () {
      yield 60;
      for (let k = 0; ; k++) { h.ring('petal', k % 2 ? 'teal' : 'green', h.many(17), k * 0.23, 1.25); yield h.rest(42); }
    })());
    for (let k = 0; ; k++) {
      const n = h.pick(4, 5, 6, 8), s = k % 2 ? 1 : -1, base = h.aim();
      for (let i = 0; i < n; i++) {
        const a = base + (i + 0.5) / n * TAU;
        h.w.lasers.serpent({
          x: h.x, y: h.y, a, v: h.speed(2.5), width: 10, length: 58, color: i % 2 ? 'teal' : 'azure', life: 340,
          steer: l => { l.a = a + s * Math.sin(l.age * 0.042) * 1.15; },
        });
      }
      h.w.emit('laser', h.x, h.y);
      yield h.rest(96);
      h.actor.wander(70, 50);
      yield h.rest(22);
    }
  }

  const BOSS = {
    name: 'Isana', title: 'Regent of the Deep', mask: 2, theme: 2,
    talk: [
      ['boss', 'A straw hat on my ocean. The gulls told me, and I did not believe them.'],
      ['hero', 'The tide has not gone out since the parade began.'],
      ['boss', 'Why would it leave? The moon has stopped, and so I may keep whatever I touch.'],
    ],
    farewell: [['boss', 'Ha! The sea gives back one hat. The smoke you smell is my cousin. He is less polite.']],
    phases: [
      { hp: 6800, time: 34, run: swell },
      { spell: 'Tide Sign "The Undertow"', hp: 8000, time: 48, run: undertow },
      { hp: 7000, time: 34, run: whirl },
      { spell: 'Thunder Sign "Forks of the Ninth Sky"', hp: 8600, time: 50, run: forks },
      { hp: 7200, time: 34, run: scales },
      { spell: 'Dragon Sign "Coils Beneath the Keel"', hp: 9600, time: 56, run: coils, gift: 'bomb' },
    ],
  };

  NP.stages[2] = { name: 'The Sea That Stands', hour: 'Midnight', scene: 2, theme: 2, boss: BOSS, run };
})(globalThis.NP);
