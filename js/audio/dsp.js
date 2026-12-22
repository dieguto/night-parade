// PROTOTYPE - NOT FOR PRODUCTION
// Sons calculados amostra a amostra. Funções puras: recebem a taxa e devolvem Float32Array, então dá para testar.
(function (NP) {
  'use strict';
  const { TAU } = Math, PI2 = Math.PI * 2;

  /** Preenche `sec` segundos com f(t, i) e normaliza no pico pedido. */
  function render(rate, sec, peak, f) {
    const n = Math.round(rate * sec), y = new Float32Array(n);
    let top = 1e-9;
    for (let i = 0; i < n; i++) { y[i] = f(i / rate, i); top = Math.max(top, Math.abs(y[i])); }
    const fade = Math.min(n, Math.round(rate * 0.004));
    for (let i = 0; i < n; i++) y[i] *= peak / top * Math.min(1, (n - i) / fade);
    return y;
  }
  const noise = seed => { const r = new NP.Rng(seed); return () => r.next() * 2 - 1; };
  const exp = Math.exp, sin = Math.sin;
  /** Filtro passa-baixa de um polo com corte variável. */
  const low = rate => { let s = 0; return (x, hz) => (s += (x - s) * (1 - exp(-PI2 * hz / rate))); };
  /** Fase acumulada, para tons que escorregam. */
  const osc = rate => { let p = 0; return hz => (p += hz / rate) * PI2; };

  /** Corda beliscada (Karplus-Strong) em 220 Hz: o koto. */
  function koto(rate) {
    const n = Math.round(rate / 220), buf = new Float32Array(n), rnd = noise(4);
    let last = 0;
    for (let i = 0; i < n; i++) buf[i] = last = last * 0.45 + rnd() * 0.55;
    let k = 0, prev = 0;
    return render(rate, 1.9, 0.9, t => { const v = buf[k]; buf[k] = (v * 0.52 + prev * 0.48) * 0.9965; prev = v; k = (k + 1) % n; return v * Math.min(1, t * 900) + 0.18 * sin(PI2 * 220 * t) * exp(-t * 5); });
  }
  /** Piano elétrico-acústico por FM em 220 Hz. */
  const piano = rate => render(rate, 2.2, 0.9, t => {
    const e = exp(-t * 2.6), m = 1.9 * exp(-t * 7) + 0.25;
    return (sin(PI2 * 220 * t + m * sin(PI2 * 220 * t)) * e + 0.35 * sin(PI2 * 440.6 * t + 0.7 * m * sin(PI2 * 660 * t)) * exp(-t * 5)) * Math.min(1, t * 700) + 0.05 * sin(PI2 * 2900 * t) * exp(-t * 90);
  });

  const drums = {
    kick: r => { const o = osc(r); return render(r, 0.32, 0.95, t => sin(o(46 + 130 * exp(-t * 34))) * exp(-t * 11) + 0.3 * sin(PI2 * 1700 * t) * exp(-t * 260)); },
    snare: r => { const x = noise(2), l = low(r); return render(r, 0.24, 0.8, t => { const n = x(); return (n - l(n, 1500)) * exp(-t * 20) + 0.6 * sin(PI2 * 190 * t) * exp(-t * 28); }); },
    hat: r => { const x = noise(3), l = low(r); return render(r, 0.07, 0.5, t => { const n = x(); return (n - l(n, 7000)) * exp(-t * 60); }); },
    taiko: r => { const o = osc(r), x = noise(5), l = low(r); return render(r, 0.9, 0.95, t => sin(o(62 + 48 * exp(-t * 22))) * exp(-t * 5.2) + 0.45 * l(x(), 900) * exp(-t * 34) + 0.25 * sin(PI2 * 168 * t) * exp(-t * 13)); },
    crash: r => { const x = noise(6), l = low(r); return render(r, 1.7, 0.6, t => { const n = x(); return (n - l(n, 4200)) * exp(-t * 2.9); }); },
  };

  const chime = (r, notes, sec, step, tone = 3.01) => render(r, sec, 0.8, t => notes.reduce((s, hz, i) => { const u = t - i * step; return u < 0 ? s : s + (sin(PI2 * hz * u) + 0.32 * sin(PI2 * hz * tone * u) * exp(-u * 18)) * exp(-u * 8) * Math.min(1, u * 800); }, 0));

  const sfx = {
    shot: r => { const x = noise(7), l = low(r); return render(r, 0.05, 0.5, t => l(x(), 3600) * exp(-t * 90) + 0.4 * sin(PI2 * (900 - 5000 * t) * t) * exp(-t * 80)); },
    fire: r => { const o = osc(r); return render(r, 0.11, 0.6, t => sin(o(1250 * exp(-t * 14) + 320)) * exp(-t * 36)); },
    laser: r => { const o = osc(r), x = noise(8), l = low(r); return render(r, 0.7, 0.8, t => { const p = o(210 - 90 * t); return (sin(p + 2.2 * sin(p * 2.01)) + 0.5 * l(x(), 2400)) * exp(-t * 5) * Math.min(1, t * 200); }); },
    charge: r => { const o = osc(r); return render(r, 0.8, 0.5, t => sin(o(300 + 900 * t * t)) * Math.min(1, t * 3) * (0.6 + 0.4 * sin(PI2 * 24 * t))); },
    graze: r => { const x = noise(9), l = low(r); return render(r, 0.06, 0.6, t => { const n = x(); return (n - l(n, 5200)) * exp(-t * 70) + 0.4 * sin(PI2 * 3100 * t) * exp(-t * 80); }); },
    kill: r => { const x = noise(10), l = low(r), o = osc(r); return render(r, 0.32, 0.85, t => l(x(), 5200 * exp(-t * 9) + 200) * 1.6 * exp(-t * 11) + 0.6 * sin(o(170 * exp(-t * 9) + 40)) * exp(-t * 11)); },
    bigkill: r => { const x = noise(11), l = low(r), o = osc(r); return render(r, 1.3, 0.95, t => l(x(), 3800 * exp(-t * 4) + 90) * 2 * exp(-t * 3.4) + sin(o(110 * exp(-t * 5) + 32)) * exp(-t * 4)); },
    hit: r => { const o = osc(r); return render(r, 0.35, 0.9, t => Math.sign(sin(o(880 * exp(-t * 12) + 60))) * 0.5 * exp(-t * 11) + sin(PI2 * 2200 * t) * exp(-t * 40)); },
    death: r => { const x = noise(12), l = low(r), o = osc(r); return render(r, 1.2, 0.95, t => l(x(), 6000 * exp(-t * 5) + 120) * 1.7 * exp(-t * 4.5) + sin(o(420 * exp(-t * 6) + 36)) * exp(-t * 3.8)); },
    bomb: r => { const x = noise(13), l = low(r), o = osc(r); return render(r, 2.4, 0.95, t => l(x(), 700 + 3800 * exp(-t * 2)) * 1.5 * Math.min(1, t * 9) * exp(-t * 1.7) + 0.9 * sin(o(52 + 70 * exp(-t * 3))) * exp(-t * 1.6)); },
    spell: r => { const o = osc(r), x = noise(14), l = low(r); return render(r, 1.4, 0.85, t => { const p = o(110 + 60 * t); return (sin(p + 3 * exp(-t * 2) * sin(p * 1.5)) * 0.7 + 0.5 * l(x(), 500 + 5000 * t)) * Math.min(1, t * 8) * exp(-Math.max(0, t - 0.35) * 4.5) + (t > 0.35 ? sin(PI2 * 1320 * t) * exp(-(t - 0.35) * 9) * 0.35 : 0); }); },
    capture: r => chime(r, [659, 784, 988, 1319, 1568], 1.2, 0.07),
    item: r => chime(r, [1568], 0.12, 0),
    star: r => chime(r, [2093], 0.07, 0),
    powerup: r => chime(r, [784, 1175], 0.45, 0.07),
    extend: r => chime(r, [784, 988, 1175, 1568, 1976], 1.1, 0.085),
    tick: r => chime(r, [1760], 0.09, 0, 2.7),
    move: r => chime(r, [880], 0.08, 0, 2.7),
    accept: r => chime(r, [587, 880], 0.4, 0.05),
    back: r => chime(r, [587, 440], 0.3, 0.05),
    thunder: r => { const x = noise(15), l = low(r), m = low(r); return render(r, 2.6, 0.9, t => l(x(), 180 + 5200 * exp(-t * 16)) * (exp(-t * 14) + 0.7 * exp(-t * 1.6) * (0.6 + 0.4 * sin(PI2 * 3.1 * t))) + 0.4 * m(x(), 90)); },
    slam: r => { const x = noise(16), l = low(r), o = osc(r); return render(r, 0.8, 0.95, t => sin(o(90 * exp(-t * 9) + 34)) * exp(-t * 6) + 0.8 * l(x(), 1800) * exp(-t * 18) + 0.35 * sin(PI2 * 523 * t + 2 * sin(PI2 * 811 * t)) * exp(-t * 9)); },
  };

  /** Resposta de um salão de madeira, dois canais. */
  function hall(rate, sec) {
    return [21, 22].map(seed => { const x = noise(seed), l = low(rate); return render(rate, sec, 0.5, t => l(x(), 5200 * exp(-t * 1.5) + 400) * exp(-t * 3.1) * Math.min(1, t * 120)); });
  }

  NP.dsp = { koto, piano, drums, sfx, hall, TAU };
})(globalThis.NP);
