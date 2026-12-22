// PROTOTYPE - NOT FOR PRODUCTION
// Fase 5: acima do mar de nuvens. Tudo o que veio antes, junto, até o sol nascer.
(function (NP) {
  'use strict';
  const { TAU } = NP.math, F = NP.config.field, { DOWN, acts } = NP;

  function* run(h) {
    yield 150;
    for (let i = 0; i < 18; i++) {
      const s = i % 2 ? 1 : -1;
      h.spawn('doll', s < 0 ? -15 : F.w + 15, 45 + (i % 6) * 18, { vx: -s * 2.3, vy: 0.5, drops: { [i % 2 ? 'point' : 'power']: 1 } }, acts.sniper('star', 'amber', 5, 0.8, 2.3, 50));
      yield 14;
    }
    yield 50;
    for (let i = 0; i < 4; i++) {
      h.spawn('bell', 60 + i * 100, -20, { hp: 560, drops: { power: 5, point: 5 } }, acts.visitor(70 + (i % 2) * 55, 440, function* (g) {
        yield i * 16;
        for (let t = 0; ; t++) {
          if (g.fair) g.ring('rice', i % 2 ? 'violet' : 'magenta', g.many(6, 3), t * 0.24 * (i % 2 ? 1 : -1), 2.1);
          yield g.rest(11);
        }
      }));
    }
    yield 360;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 9; i++) {
        h.spawn('lantern', 45 + i * 41, -15 - (k ? i : 8 - i) * 9, { vy: 1.9, drops: { [i % 2 ? 'point' : 'power']: 1 } }, acts.bloomer('pearl', 'violet', 10, 1.9, 48));
      }
      yield 130;
    }
    yield* h.quiet(240);
    for (const s of [-1, 1]) {
      h.spawn('shrine', F.w / 2 + s * 105, -40, { hp: 2600, drops: { power: 12, point: 14, bomb: s > 0 ? 1 : 0 } }, acts.visitor(110, 860, function* (g) {
        for (let k = 0; ; k++) {
          for (let i = 0; i < 6; i++) { g.ring('butterfly', s > 0 ? 'magenta' : 'violet', g.many(7, 4), k + i * 0.12 * s, 1.9); yield g.rest(8); }
          g.fan('kunai', 'amber', g.many(7, 3), g.aim(), 0.8, 2.7);
          yield g.rest(30);
        }
      }));
    }
    yield* h.quiet(960);
    yield 110;
    yield* h.face(BOSS);
  }

  function* court(h) {
    for (let k = 0; ; k++) {
      for (let i = 0; i < 6; i++) {
        h.ring('star', i % 2 ? 'amber' : 'violet', h.many(16), k * 0.5 + i * 0.075, 1.3 + i * 0.22);
        yield 3;
      }
      yield h.rest(18);
      for (let i = 0; i < 4; i++) { h.fan('kunai', 'white', h.many(5, 3), h.aim(), 0.55, 2.6 + i * 0.25); yield 4; }
      yield h.rest(14);
      if (k % 2) h.actor.wander(100, 32);
    }
  }

  /** Doze luas crescem em órbita; cada uma solta crescentes para dentro e para fora. */
  function* phases(h) {
    h.actor.moveTo(F.w / 2, 140, 40);
    yield 40;
    for (let k = 0; ; k++) {
      const s = k % 2 ? -1 : 1, n = h.pick(8, 10, 12, 12), base = h.rng.angle();
      for (let i = 0; i < n; i++) {
        const a = base + i / n * TAU, plan = [];
        for (let t = 34; t < 250; t += h.pick(34, 26, 20, 16)) {
          plan.push([t, b => {
            const out = Math.atan2(b.y - h.y, b.x - h.x);
            for (const q of [0.9, -2.2]) h.fire('rice', t % 4 ? 'azure' : 'violet', out + s * q, 1.35, { x: b.x, y: b.y });
          }]);
        }
        h.w.bullets.fire({ x: h.x, y: h.y, a, v: h.speed(1.55), curve: s * 0.0105, kind: 'moon', color: i % 2 ? 'white' : 'azure', scale: 0.8, plan });
      }
      h.sound(h.x, h.y);
      yield h.rest(64);
      h.fan('orb', 'amber', h.pick(1, 3, 3, 5), h.aim(), 0.8, 2.1);
      yield h.rest(66);
    }
  }

  function* veil(h) {
    for (let t = 0; ; t++) {
      const n = h.many(5, 3);
      h.ring('butterfly', 'magenta', n, t * 0.19, 2, { curve: 0.004 });
      h.ring('rice', 'violet', n * 2, -t * 0.13, 2.3);
      if (t % 14 === 13) { h.fan('orb', 'white', h.many(7, 3), h.aim(), 1, 2.4); h.actor.wander(110, 34); }
      yield h.rest(10);
    }
  }

  /** O rio de estrelas serpenteia pelo campo: dentro dele há passagem, e as margens transbordam. */
  function* river(h) {
    const bed = y => F.w / 2 + Math.sin(y * 0.011 + phase) * 96;
    let phase = 0;
    h.also((function* () {
      yield 70;
      while (true) { h.fan('orb', 'amber', h.pick(1, 1, 3, 3), h.aim(), 0.35, 1.9); yield h.rest(62); }
    })());
    const half = h.pick(62, 54, 47, 42);
    for (let t = 0; ; t++) {
      phase = t * 0.012;
      // As margens: estrelas que descem seguindo o leito.
      for (const s of [-1, 1]) {
        const x0 = bed(0), p0 = phase;
        // Cada margem abre uma porta de tempos em tempos, em horas trocadas: ninguém fica preso do lado de fora.
        if ((t + (s > 0 ? 9 : 0)) % 18 > 2) h.w.bullets.fire({
          x: x0 + s * half, y: -8, a: DOWN, v: h.speed(1.9), kind: 'star', color: s > 0 ? 'azure' : 'violet', tag: 1,
          plan: Array.from({ length: 70 }, (_, i) => [1 + i * 5, b => {
            const x1 = F.w / 2 + Math.sin((b.y + b.v * 5) * 0.011 + p0) * 96 + s * half;
            b.a = Math.atan2(b.v * 5, x1 - b.x);
          }]),
        });
        // O que transborda: arroz correndo da margem para fora.
        {
          for (let i = 0; i < h.pick(1, 2, 3, 4); i++) {
            const y = h.rng.range(-10, F.h * 0.62);
            h.fire('rice', 'rose', (s > 0 ? 0 : Math.PI) + s * (0.6 + h.rng.spread(0.22)), 1.15, { x: bed(y) + s * (half + 14), y, warm: 16 });
          }
        }
      }
      if (t % 4 === 0) h.sound(h.x, h.y);
      if (t % 30 === 0) h.actor.moveTo(bed(110), 110, 60);
      yield h.pick(8, 7, 6, 6);
    }
  }

  /** Mil noites dobradas: borboletas abrem, pousam no ar e dobram todas para o mesmo lado. */
  function* folded(h) {
    for (let k = 0; ; k++) {
      const s = k % 2 ? 1 : -1;
      for (let i = 0; i < h.pick(3, 4, 5, 6); i++) {
        h.ring('butterfly', ['magenta', 'violet', 'rose'][i % 3], h.many(15), k * 0.37 + i * 0.09 * s, 3.4 - i * 0.25, {
          accel: -0.075, vmin: 0,
          plan: [[58 + i * 4, b => { b.a += s * 1.9; b.v = 0; b.accel = 0.028; b.vmax = h.speed(1.95); h.fire('pearl', 'white', b.a + Math.PI, 1.05, { x: b.x, y: b.y }); }]],
        });
        yield 6;
      }
      yield h.rest(54);
      h.fan('kunai', 'amber', h.many(7, 3), h.aim(), 0.7, 2.4);
      h.actor.wander(90, 44);
      yield h.rest(40);
    }
  }

  function* crown(h) {
    for (let t = 0; ; t++) {
      const n = h.many(9, 5), sway = Math.sin(t * 0.09) * 1.3;
      h.ring('talisman', 'red', n, sway, 2.2);
      h.ring('talisman', 'amber', n, -sway + 0.2, 1.9);
      if (t % 10 === 9) { h.ring('bubble', 'white', h.many(12), h.rng.angle(), 1.5); h.actor.wander(100, 34); }
      yield h.rest(12);
    }
  }

  /** Todas as máscaras voltam: um eco de cada fase, um por cima do outro. */
  function* parade(h) {
    const acts4 = [
      function* () { // raposa: ondas na água
        for (let i = 0; i < 4; i++) {
          const x = h.rng.range(60, F.w - 60), y = h.rng.range(110, 220);
          h.w.emit('charge', x, y);
          h.ring('pearl', 'orange', h.many(20), h.rng.angle(), 1.25, { x, y, warm: 26 });
          yield h.rest(20);
        }
      },
      function* () { // neve: cristal que para e se desfaz
        for (let r = 0; r < 4; r++) {
          h.ring('shard', r % 2 ? 'white' : 'azure', h.many(5, 3) * 6, r * 0.05, 4.4 - r * 0.7, { accel: -0.1, vmin: 0, plan: [[54, b => { b.a += 1.2; b.v = 0; b.accel = 0.025; b.vmax = h.speed(1.9); }]] });
        }
        yield h.rest(76);
      },
      function* () { // mar: serpentes
        const n = h.pick(3, 4, 5, 6), base = h.aim();
        for (let i = 0; i < n; i++) {
          const a = base + (i + 0.5) / n * TAU;
          h.w.lasers.serpent({ x: h.x, y: h.y, a, v: h.speed(2.9), width: 9, length: 46, color: 'teal', life: 260, steer: l => { l.a = a + Math.sin(l.age * 0.05) * 1.1; } });
        }
        h.w.emit('laser', h.x, h.y);
        yield h.rest(76);
      },
      function* () { // forja: brasas com peso
        for (let i = 0; i < 12; i++) { h.fan('ember', i % 2 ? 'red' : 'amber', h.many(6, 3), -DOWN + h.rng.spread(0.5), 1.9, h.rng.range(2, 3.4), { gy: 0.03, margin: 160 }); yield h.rest(7); }
      },
    ];
    h.also((function* () { yield 50; while (true) { h.fan('star', 'violet', h.pick(1, 3, 5, 5), h.aim(), 0.9, 2); yield h.rest(70); } })());
    for (let k = 0; ; k++) {
      h.also(acts4[k % 4]());
      h.actor.wander(90, 44);
      yield h.rest(74);
    }
  }

  /** Primeira luz: quanto menos vida ela tem, mais o dia força a passagem. */
  function* firstLight(h) {
    const boss = h.actor;
    boss.moveTo(F.w / 2, 125, 50);
    yield 50;
    h.also((function* () {
      yield 200;
      for (let k = 0; ; k++) {
        const n = h.pick(5, 6, 7, 8), base = h.aim() + TAU / n / 2, s = k % 2 ? 1 : -1;
        for (let i = 0; i < n; i++) h.w.lasers.beam({ x: h.x, y: h.y, a: base + i / n * TAU, color: 'amber', width: 13, warn: 80, hold: 90, turn: s * 0.0022 });
        yield h.rest(330);
      }
    })());
    for (let t = 0; ; t++) {
      const heat = 1 - Math.min(boss.hp / boss.hpMax, 0.35 + 0.65 * boss.time / boss.timeMax);
      const arms = h.many(5 + heat * 4, 4);
      h.ring('petal', 'amber', arms, t * 0.137 + Math.sin(t * 0.02) * 2, 1.7 + heat * 0.35);
      if (heat > 0.25) h.ring('pearl', 'rose', arms, -t * 0.101, 1.45 + heat * 0.35);
      if (heat > 0.55 && t % 4 === 0) h.ring('star', 'white', h.many(8, 5), t * 0.05, 1.25);
      if (t % 26 === 25) h.ring('moon', 'orange', h.pick(6, 8, 9, 11), h.rng.angle(), 1.35, { scale: 0.8 });
      yield h.rest(8);
    }
  }

  const BOSS = {
    name: 'Tokoyo', title: 'Who Keeps the Night', mask: 4, theme: 4,
    talk: [
      ['boss', 'You have come to the front of the parade. No one has ever wanted to see the end of it.'],
      ['hero', 'It is a beautiful night. It is also nine days long.'],
      ['boss', 'When the sun rises they all go home, and I am a mask on a wall again.'],
      ['hero', 'Then I will come to that wall next year. Now, please, the morning.'],
      ['boss', 'Take it from me.'],
    ],
    farewell: [
      ['boss', 'Ah. So that is its colour. I had forgotten.'],
      ['hero', 'Next year, then.'],
    ],
    phases: [
      { hp: 8800, time: 36, run: court },
      { spell: 'Moon Sign "Twelve Phases"', hp: 9800, time: 54, run: phases },
      { hp: 9000, time: 36, run: veil },
      { spell: 'River Sign "Banks of the Milky Way"', hp: 10500, time: 56, run: river },
      { spell: 'Dream Sign "A Thousand Folded Nights"', hp: 10500, time: 56, run: folded },
      { hp: 9000, time: 36, run: crown },
      { spell: 'Parade Sign "All the Masks Return"', hp: 12000, time: 64, run: parade, gift: 'bomb' },
      { spell: 'Dawn Sign "First Light"', hp: 15000, time: 80, run: firstLight },
    ],
  };

  NP.stages[4] = { name: 'Above the Cloud Sea', hour: 'Before Dawn', scene: 4, theme: 4, boss: BOSS, run };
})(globalThis.NP);
