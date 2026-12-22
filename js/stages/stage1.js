// PROTOTYPE - NOT FOR PRODUCTION
// Fase 1: portais afogados ao pôr do sol. Ensina a mirar, a raspar e a ler anéis com folga.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field, { DOWN, acts } = NP;

  function* arc(h, side, n, act) {
    for (let i = 0; i < n; i++) {
      const x = side < 0 ? -15 : F.w + 15;
      h.spawn('lantern', x, 60 + (i % 3) * 26, { vx: -side * 1.7, vy: 0.35, drops: i % 2 ? { power: 1 } : { point: 1 } }, act);
      yield 22;
    }
  }

  function* run(h) {
    yield 150;
    yield* arc(h, -1, 7, acts.sniper('pearl', 'amber', 1, 0, 1.7, 90));
    yield 70;
    yield* arc(h, 1, 7, acts.sniper('pearl', 'amber', 1, 0, 1.7, 90));
    yield 90;
    for (let i = 0; i < 9; i++) {
      h.spawn('doll', 60 + (i * 137) % 300, -15, { vy: 1.25, drops: { power: 1, point: 1 } }, acts.sniper('talisman', 'red', 3, 0.5, 1.6, 100));
      yield 26;
    }
    yield 130;
    for (const x of [120, 300]) {
      h.spawn('bell', x, -20, { hp: 260, drops: { power: 4, point: 3 } }, acts.visitor(110, 330, acts.bloomer('rice', 'orange', 16, 1.45, 62)));
    }
    yield 200;
    yield* arc(h, -1, 6, acts.sniper('pearl', 'rose', 2, 0.3, 1.8, 80));
    yield* h.quiet(200);
    h.spawn('shrine', F.w / 2, -40, { hp: 1500, drops: { power: 12, point: 8 } }, acts.visitor(115, 700, function* (g) {
      for (let k = 0; ; k++) {
        g.ring('orb', 'red', g.many(14), k * 0.13, 1.3);
        yield g.rest(34);
        g.fan('rice', 'amber', g.many(5), g.aim(), 0.8, 2);
        yield g.rest(46);
      }
    }));
    yield 200;
    yield* arc(h, 1, 6, acts.sniper('pearl', 'amber', 1, 0, 1.8, 90));
    yield* h.quiet(520);
    yield 90;
    yield* h.face(BOSS);
  }

  /** Brasas soltas: anéis lentos e uma pergunta mirada. */
  function* embers(h) {
    for (let k = 0; ; k++) {
      h.ring('pearl', 'orange', h.many(20), k * 0.11, 1.35);
      yield h.rest(26);
      for (let i = 0; i < 3; i++) h.fan('rice', 'red', h.many(5, 3), h.aim(), 0.9, 1.7 + i * 0.28);
      yield h.rest(56);
      if (k % 2) h.actor.wander(60, 45);
    }
  }

  /** Lanternas caem na água e cada uma abre ondas. */
  function* ripples(h) {
    for (let k = 0; ; k++) {
      const n = h.pick(2, 3, 4, 5);
      for (let i = 0; i < n; i++) {
        const tx = F.w * ((i + 0.5) / n) + h.rng.spread(34), ty = h.rng.range(120, 235);
        const n2 = h.many(16), wave = h.pick(1, 2, 2, 3);
        const d = Math.hypot(tx - h.x, ty - h.y), a = Math.atan2(ty - h.y, tx - h.x);
        const rings = [];
        for (let r = 0; r < wave; r++) {
          rings.push([54 + r * 20, b => { h.ring('pearl', r % 2 ? 'amber' : 'orange', n2, h.rng.angle(), 1.12, { x: b.x, y: b.y }); }]);
        }
        rings.push([54 + wave * 20 - 18, b => { b.dead = true; }]);
        h.w.bullets.fire({ x: h.x, y: h.y, a, v: d / 46, kind: 'orb', color: 'red', plan: [[46, b => { b.v = 0; }], ...rings] });
        yield 9;
      }
      h.sound(h.x, h.y);
      yield h.rest(74);
      h.actor.wander(50, 50);
      if (k % 2) h.fan('talisman', 'magenta', h.many(5, 3), h.aim(), 0.7, 1.9);
      yield h.rest(30);
    }
  }

  function* twin(h) {
    for (let k = 0; ; k++) {
      const n = h.many(6, 4);
      h.ring('petal', 'rose', n, k * 0.115, 1.7);
      h.ring('petal', 'amber', n, -k * 0.115 + 0.3, 1.45);
      if (k % 26 === 25) { h.actor.wander(70, 40); h.fan('orb', 'red', h.pick(1, 3, 3, 5), h.aim(), 0.6, 2.1); }
      yield h.rest(8);
    }
  }

  /** Nove caudas que varrem o céu; o caminho seguro balança com elas. */
  function* tails(h) {
    for (let t = 0; ; t++) {
      const sway = Math.sin(t * 0.045) * 0.55;
      for (let i = 0; i < 9; i++) {
        const a = DOWN + sway + i / 9 * TAU;
        h.fire('ember', i % 3 ? 'orange' : 'red', a, 1.9, { curve: Math.cos(t * 0.045) * 0.0035, off: 10 });
      }
      h.sound(h.x, h.y);
      if (t % h.pick(24, 17, 13, 10) === 0) h.fan('pearl', 'amber', h.pick(1, 2, 3, 3), h.aim(), 0.5, 1.6);
      yield h.rest(7);
    }
  }

  const BOSS = {
    name: 'Akane', title: 'Fox of the Last Light', mask: 0, theme: 0,
    talk: [
      ['boss', 'Lanterns lit, gates open. You walk the wrong way, little straw hat.'],
      ['hero', 'The sun has been setting for nine days. I came to ask why.'],
      ['boss', 'Because tonight the parade is long, and nobody wants it to end. Shall we dance?'],
    ],
    farewell: [['boss', 'Hot feet! Follow the snow, then. It fell on the wrong side of the mountain.']],
    phases: [
      { hp: 4200, time: 32, run: embers },
      { spell: 'Lantern Sign "Ripples at the Drowned Gates"', hp: 5200, time: 45, run: ripples },
      { hp: 4600, time: 32, run: twin },
      { spell: 'Fox Sign "Nine Tails at Sundown"', hp: 6400, time: 50, run: tails },
    ],
  };

  NP.stages[0] = { name: 'The Drowned Gates', hour: 'Dusk', scene: 0, theme: 0, boss: BOSS, run };
})(globalThis.NP);
