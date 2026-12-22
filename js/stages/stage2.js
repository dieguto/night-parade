// PROTOTYPE - NOT FOR PRODUCTION
// Fase 2: pinheiros sob a lua azul. Projéteis que param, esperam e mudam de rumo.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field, { DOWN, acts } = NP;

  function* run(h) {
    yield 150;
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1;
      h.spawn('doll', F.w / 2 + s * (60 + i * 11), -15, { vy: 1.5, vx: -s * 0.3, drops: { [i % 3 ? 'point' : 'power']: 1 } }, acts.sniper('shard', 'azure', 3, 0.35, 1.9, 75));
      yield 18;
    }
    yield 80;
    for (const x of [90, 330, 210]) {
      h.spawn('bell', x, -20, { hp: 300, drops: { power: 4, point: 3 } }, acts.visitor(x === 210 ? 70 : 125, 380, acts.bloomer('pearl', 'white', 18, 1.5, 48, 0.17)));
      yield 60;
    }
    yield 180;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 8; i++) {
        const s = k ? 1 : -1;
        h.spawn('lantern', s < 0 ? -15 : F.w + 15, 50 + i * 12, { vx: -s * 2.1, vy: 0.1, drops: { [i % 2 ? 'point' : 'power']: 1 } }, function* (g) {
          yield 24;
          while (true) {
            if (g.fair) g.fire('shard', 'blue', DOWN + g.rng.spread(0.25), 0.7, { accel: 0.016, vmax: 2.6 });
            g.sound(g.x, g.y);
            yield g.rest(20);
          }
        });
        yield 14;
      }
      yield 90;
    }
    yield* h.quiet(240);
    h.spawn('shrine', F.w / 2, -40, { hp: 2000, drops: { power: 14, point: 10, bomb: 1 } }, acts.visitor(110, 760, function* (g) {
      for (let k = 0; ; k++) {
        const n = g.many(6, 5) * 3;
        for (let i = 0; i < 3; i++) g.ring('shard', i ? 'azure' : 'white', n, k * 0.21, 1.1 + i * 0.35);
        yield g.rest(56);
        g.fan('orb', 'blue', g.pick(1, 3, 3, 5), g.aim(), 0.7, 1.8);
        yield g.rest(24);
      }
    }));
    yield* h.quiet(900);
    yield 90;
    yield* h.face(BOSS);
  }

  function* flurry(h) {
    for (let k = 0; ; k++) {
      const arms = 6, a = h.rng.angle();
      for (let r = 0; r < h.pick(4, 5, 7, 9); r++) {
        for (let i = 0; i < arms; i++) for (const s of r ? [-1, 1] : [0]) h.fire('shard', r % 2 ? 'azure' : 'white', a + i / arms * TAU + s * r * 0.052, 2.2 - r * 0.09);
      }
      h.sound(h.x, h.y);
      yield h.rest(30);
      h.ring('pearl', 'blue', h.many(22), h.rng.angle(), 1.3);
      yield h.rest(26);
      if (k % 2) h.actor.wander(80, 40);
    }
  }

  /** Um cristal de neve cresce em silêncio, para, e depois se desfaz. */
  function* sixfold(h) {
    for (let k = 0; ; k++) {
      const base = h.rng.angle(), cx = h.x, cy = h.y, pts = [];
      const steps = h.pick(5, 6, 7, 8);
      for (let r = 1; r <= steps; r++) {
        pts.push([r / steps, 0]);
        if (r >= 2) for (const s of [-1, 1]) for (let q = 1; q <= Math.min(r - 1, 3); q++) pts.push([r / steps, s * q * 0.075]);
      }
      const size = 150;
      for (let i = 0; i < 6; i++) {
        for (const [r, s] of pts) {
          const a = base + i / 6 * TAU, px = Math.cos(a) * r - Math.sin(a) * s, py = Math.sin(a) * r + Math.cos(a) * s;
          const d = Math.hypot(px, py) * size, dir = Math.atan2(py, px);
          const out = dir + (k % 2 ? 1 : -1) * (0.5 + r * 0.7);
          h.w.bullets.fire({
            x: cx, y: cy, a: dir, v: d / 40, kind: 'shard', color: r > 0.7 ? 'white' : 'azure',
            plan: [[40, b => { b.v = 0.0001; }], [66 + Math.round((1 - r) * 34), b => { b.a = out; b.v = 0.2; b.accel = 0.02; b.vmax = h.speed(1.75); }]],
          });
        }
      }
      h.sound(cx, cy);
      yield h.rest(62);
      h.fan('orb', 'blue', h.pick(1, 3, 3, 5), h.aim(), 0.8, 1.7);
      h.actor.wander(90, 50);
      yield h.rest(62);
    }
  }

  function* stall(h) {
    for (let k = 0; ; k++) {
      h.ring('rice', k % 2 ? 'azure' : 'violet', h.many(26), k * 0.09, 3.2, {
        accel: -0.09, vmin: 0,
        plan: [[52, b => { b.a += (k % 2 ? 1 : -1) * 1.05; b.v = 0; b.accel = 0.03; b.vmax = h.speed(2); }]],
      });
      yield h.rest(24);
      if (k % 5 === 4) { h.fan('bubble', 'white', h.pick(1, 3, 3, 5), h.aim(), 1, 1.5); h.actor.wander(80, 40); }
    }
  }

  /** Nevasca: o vento muda de lado e a neve inteira muda com ele. */
  function* whiteout(h) {
    h.also((function* () {
      for (let k = 0; ; k++) { h.ring('bubble', 'white', h.many(9, 6), h.rng.angle(), 1.15); h.actor.wander(90, 60); yield h.rest(96); }
    })());
    for (let t = 0; ; t++) {
      const wind = Math.sin(t * 0.021) * 0.95;
      for (let i = 0; i < h.pick(1, 2, 2, 3); i++) {
        h.w.bullets.fire({
          x: h.rng.range(-60, F.w + 60), y: -10, a: DOWN - wind * 0.75 + h.rng.spread(0.08), v: h.speed(h.rng.range(1.4, 2.3)),
          kind: h.rng.next() < 0.25 ? 'shard' : 'pearl', color: h.rng.next() < 0.5 ? 'white' : 'azure', margin: 80,
        });
      }
      if (t % 5 === 0) h.sound(h.x, 0);
      yield h.pick(5, 4, 3, 3);
    }
  }

  /** Abóbada de gelo: colunas penduradas com um vão que anda; o que sai da chefe congela e estilhaça. */
  function* cathedral(h) {
    h.also((function* () {
      yield 40;
      for (let k = 0; ; k++) {
        h.ring('orb', 'azure', h.many(12, 7), h.rng.angle(), 1.9, {
          plan: [[58, b => { b.v = 0; }], [96, b => {
            b.dead = true;
            for (let i = 0; i < 3; i++) h.fire('pearl', 'white', b.a + 1.9 + i / 3 * TAU, 1.15, { x: b.x, y: b.y });
          }]],
        });
        yield h.rest(120);
      }
    })());
    let gap = F.w / 2;
    for (let k = 0; ; k++) {
      const n = h.pick(13, 16, 19, 22), room = h.pick(44, 38, 33, 29);
      gap = NP.math.clamp(gap + h.rng.spread(110), 60, F.w - 60);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n * F.w;
        if (Math.abs(x - gap) < room) continue;
        const wait = 34 + Math.round(Math.abs(x - gap) * 0.09);
        for (let j = 0; j < 3; j++) {
          h.w.bullets.fire({
            x, y: 10 + j * 13, a: DOWN, v: 0.0001, kind: 'shard', color: j === 2 ? 'white' : 'blue', warm: 24,
            plan: [[wait, b => { b.accel = 0.05; b.vmax = h.speed(2.9); }]],
          });
        }
      }
      h.sound(gap, 0);
      if (k % 2) h.actor.wander(70, 40);
      yield h.rest(76);
    }
  }

  const BOSS = {
    name: 'Fubuki', title: 'The Snow Widow', mask: 1, theme: 1,
    talk: [
      ['boss', 'Hush. The mountain is asleep, and I have only just covered it.'],
      ['hero', 'You buried the road. People live at the end of it.'],
      ['boss', 'Then they are warm, and you are not. Stand still a moment. It stops hurting.'],
    ],
    farewell: [['boss', 'So stubborn, so warm. The river under the ice runs to the sea. Go before I miss you.']],
    phases: [
      { hp: 5600, time: 32, run: flurry },
      { spell: 'Frost Sign "Six-Petalled Silence"', hp: 6800, time: 48, run: sixfold },
      { hp: 6000, time: 32, run: stall },
      { spell: 'Snow Sign "Whiteout Procession"', hp: 7400, time: 46, run: whiteout },
      { spell: 'Ice Sign "Cathedral of Icicles"', hp: 8000, time: 52, run: cathedral, gift: 'life' },
    ],
  };

  NP.stages[1] = { name: 'Pines Beneath the Blue Moon', hour: 'Nightfall', scene: 1, theme: 1, boss: BOSS, run };
})(globalThis.NP);
