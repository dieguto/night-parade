// PROTOTYPE - NOT FOR PRODUCTION
// Mesa de som: efeitos por acontecimento e um sequenciador que agenda a música um pouco à frente do relógio.
(function (NP) {
  'use strict';
  const { dsp, score } = NP, F = NP.config.field;

  /** Volume e espera mínima (s) por efeito, para mil projéteis não virarem mil sons. */
  const MIX = {
    shot: [0.10, 0.055], fire: [0.13, 0.05], laser: [0.34, 0.12], charge: [0.16, 0.25], graze: [0.28, 0.035], kill: [0.34, 0.04], bigkill: [0.7, 0.2], hit: [0.6, 0.1],
    death: [0.8, 0.2], bomb: [0.85, 0.2], spell: [0.65, 0.2], capture: [0.5, 0.2], item: [0.13, 0.04], star: [0.07, 0.045], powerup: [0.32, 0.1], extend: [0.5, 0.2],
    tick: [0.4, 0.1], move: [0.3, 0.03], accept: [0.42, 0.05], back: [0.36, 0.05], thunder: [0.6, 0.35], slam: [0.6, 0.08],
  };
  const EVENTS = { break: 'bigkill', bossdown: 'bomb', cancel: null, line: 'move' };

  NP.Audio = class Audio {
    constructor() { this.ctx = null; this.volume = { music: 0.7, sound: 0.8 }; this.last = {}; this.song = null; this.want = null; }

    /** Só pode nascer depois de um toque ou tecla. */
    wake() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const c = this.ctx = new C(), r = c.sampleRate;
      const buffer = (...channels) => { const b = c.createBuffer(channels.length, channels[0].length, r); channels.forEach((y, i) => b.copyToChannel(y, i)); return b; };
      const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
      const limit = c.createDynamicsCompressor();
      limit.threshold.value = -12; limit.ratio.value = 6; limit.attack.value = 0.003; limit.release.value = 0.2;
      limit.connect(c.destination);
      this.master = gain(0.85, limit);
      this.music = gain(this.volume.music, this.master); this.sound = gain(this.volume.sound, this.master);
      this.duck = gain(1, this.music);
      const hall = c.createConvolver(); hall.buffer = buffer(...dsp.hall(r, 1.9)); hall.connect(gain(0.5, this.duck));
      this.wet = hall;
      this.inst = { koto: buffer(dsp.koto(r)), piano: buffer(dsp.piano(r)) };
      for (const k in dsp.drums) this.inst[k] = buffer(dsp.drums[k](r));
      this.fx = {};
      // Um efeito por vez, para o primeiro toque não travar a tela.
      const names = Object.keys(dsp.sfx), next = () => { const n = names.shift(); if (!n) return; this.fx[n] = buffer(dsp.sfx[n](r)); setTimeout(next, 0); };
      next();
      setInterval(() => this.pump(), 60);
      if (this.want) this.play(...this.want);
    }

    set(kind, v) { this.volume[kind] = v; const g = kind === 'music' ? this.music : this.sound; if (g) g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

    hit(name, x = F.w / 2) {
      const m = MIX[name];
      if (!m || !this.ctx || !this.fx[name] || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - (this.last[name] || -9) < m[1]) return;
      this.last[name] = now;
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
      s.buffer = this.fx[name]; g.gain.value = m[0]; p.pan.value = NP.math.clamp((x / F.w - 0.5) * 1.1, -0.7, 0.7);
      s.connect(g).connect(p).connect(this.sound); s.start();
    }

    react(e) {
      if (e.type === 'spellend') { if (e.data.caught) this.hit('capture'); return; }
      const name = e.type in EVENTS ? EVENTS[e.type] : e.type;
      if (name) this.hit(name, e.x);
      if ((e.type === 'bomb' || e.type === 'bossdown') && this.ctx) { const g = this.duck.gain, t = this.ctx.currentTime; g.setTargetAtTime(0.45, t, 0.03); g.setTargetAtTime(1, t + 1.1, 0.5); }
    }

    // ------------------------------------------------------------ música
    /** @param {number} theme @param {'title'|'road'|'boss'} mood */
    play(theme, mood) {
      this.want = [theme, mood];
      if (!this.ctx) return;
      if (this.song && this.song.theme === theme && this.song.mood === mood) return;
      this.hush();
      const T = NP.themes[theme], a = score.unroll(T.a), b = score.unroll(T.b), out = this.ctx.createGain();
      out.connect(this.duck);
      const bpm = mood === 'boss' ? T.bpm[1] : mood === 'title' ? 84 : T.bpm[0];
      const order = mood === 'boss' ? [a, b, a, b, b] : [a, a, b, a, b];
      this.song = { theme, mood, root: T.root, out, step: 60 / bpm / 2, order, part: 0, at: 0, time: this.ctx.currentTime + 0.12, lap: 0 };
    }

    /** Silencia a música atual devagar. */
    hush(sec = 0.5) {
      const s = this.song;
      if (!s) return;
      s.out.gain.setTargetAtTime(0, this.ctx.currentTime, sec / 3);
      setTimeout(() => s.out.disconnect(), sec * 1000 + 2500);
      this.song = null;
    }

    pump() {
      const s = this.song;
      if (!s || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (s.time < now - 0.3) s.time = now + 0.05; // a aba dormiu: retoma sem despejar notas atrasadas
      while (s.time < now + 0.25) {
        this.step(s, s.order[s.part], s.at, s.time);
        s.time += s.step;
        if (++s.at >= s.order[s.part].steps) { s.at = 0; if (++s.part >= s.order.length) { s.part = 0; s.lap++; } }
      }
    }

    step(s, part, i, t) {
      const bar = Math.floor(i / 8), k = i % 8, ch = part.chords[bar], { root, mood, step } = s, boss = mood === 'boss', title = mood === 'title', high = s.part > 1 || s.lap > 0;
      const swing = [0, 1, 2, 1, 0, 2, 1, 2][k];
      // Arpejo: koto no caminho, piano corrido no chefe.
      if (boss) { this.sample(s, 'piano', root + 12 + ch[swing] + (k % 4 === 3 ? 12 : 0), t, 0.15, -0.3); this.sample(s, 'piano', root + 24 + ch[(swing + 1) % 3], t + step / 2, 0.085, 0.3); } else this.sample(s, 'koto', root + 12 + ch[swing] + (k > 3 ? 12 : 0), t, title ? 0.16 : 0.17, k % 2 ? 0.35 : -0.35, title ? 0.7 : 0.3);
      if (k === 0) this.pad(s, ch.map(n => root + 12 + n), t, step * 8, title ? 0.040 : 0.026);
      if (!title && (boss ? k % 2 === 0 || k === 7 : k === 0 || k === 3 || k === 6)) this.bass(s, root - 12 + ch[0] % 12 + (boss && k === 6 ? 12 : 0), t, step * (boss ? 0.9 : 1.7));
      for (const n of part.notes) {
        if (n.at !== i) continue;
        const hz = root + 12 + n.pitch, long = n.long * step;
        if (title) this.sample(s, 'piano', hz, t, 0.20, 0, 0.8);
        else if (boss) { this.lead(s, hz, t, long, 0.080); if (high) this.sample(s, 'piano', hz + 12, t, 0.10, 0.2); } else { this.flute(s, hz, t, long, 0.12); if (high) this.sample(s, 'koto', hz, t, 0.12, 0.15); }
      }
      if (title) { if (k === 0 && bar % 4 === 0) this.drum(s, 'taiko', t, 0.25); return; }
      const fill = bar % 8 === 7 && k > 3;
      if (boss) {
        if (k % 2 === 0) this.drum(s, 'kick', t, 0.34);
        if (k === 2 || k === 6) this.drum(s, 'snare', t, 0.22);
        this.drum(s, 'hat', t, 0.07); this.drum(s, 'hat', t + step / 2, k % 2 ? 0.09 : 0.045);
        if (fill) { this.drum(s, 'taiko', t, 0.32); this.drum(s, 'taiko', t + step / 2, 0.22); }
        if (i === 0) this.drum(s, 'crash', t, 0.16);
      } else if (high || bar > 3) {
        if (k === 0 || k === 3) this.drum(s, 'taiko', t, k ? 0.17 : 0.27);
        if (k === 4) this.drum(s, 'snare', t, 0.10);
        if (k % 2) this.drum(s, 'hat', t, 0.05);
        if (fill) this.drum(s, 'taiko', t, 0.16 + k * 0.02);
      } else if (k === 0) this.drum(s, 'taiko', t, 0.2);
    }

    static hz(midi) { return 440 * 2 ** ((midi - 69) / 12); }

    /** Saída com volume e posição, com um tanto de salão. */
    route(s, vol, pan = 0, wet = 0.25) {
      const g = this.ctx.createGain(), p = this.ctx.createStereoPanner(), w = this.ctx.createGain();
      g.gain.value = vol; p.pan.value = pan; w.gain.value = wet;
      g.connect(p).connect(s.out); p.connect(w).connect(this.wet);
      return g;
    }

    sample(s, name, midi, t, vol, pan = 0, wet = 0.25) {
      const b = this.ctx.createBufferSource();
      b.buffer = this.inst[name]; b.playbackRate.value = 2 ** ((midi - 57) / 12);
      b.connect(this.route(s, vol, pan, wet)); b.start(t);
    }

    drum(s, name, t, vol) { const b = this.ctx.createBufferSource(); b.buffer = this.inst[name]; b.connect(this.route(s, vol, 0, name === 'taiko' ? 0.35 : 0.06)); b.start(t); }

    /** Vozes de oscilador com envelope e filtro. */
    voice(s, { midi, t, long, vol, waves, cut, attack, release, vibrato = 0, wet }) {
      const c = this.ctx, g = this.route(s, 0, 0, wet), f = c.createBiquadFilter(), end = t + long + release;
      f.type = 'lowpass'; f.frequency.setValueAtTime(cut[0], t); f.frequency.linearRampToValueAtTime(cut[1], t + attack * 2); f.frequency.linearRampToValueAtTime(cut[2], end); f.Q.value = 0.8;
      f.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol * 0.9, Math.max(t + attack, t + long * 0.9)); g.gain.linearRampToValueAtTime(0, end);
      for (const [type, detune, level] of waves) {
        const o = c.createOscillator(), l = c.createGain();
        o.type = type; o.frequency.value = Audio.hz(midi); o.detune.value = detune; l.gain.value = level;
        if (vibrato) { const v = c.createOscillator(), d = c.createGain(); v.frequency.value = 5.6; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(vibrato, t + 0.28); v.connect(d).connect(o.detune); v.start(t); v.stop(end); }
        o.connect(l).connect(f); o.start(t); o.stop(end + 0.02);
      }
    }

    lead(s, midi, t, long, vol) { this.voice(s, { midi, t, long: long * 0.92, vol, waves: [['sawtooth', -5, 0.6], ['sawtooth', 6, 0.6], ['square', 0, 0.22]], cut: [900, 4200, 1700], attack: 0.018, release: 0.07, vibrato: 14, wet: 0.35 }); }
    flute(s, midi, t, long, vol) { this.voice(s, { midi, t, long: long * 0.95, vol, waves: [['sine', 0, 0.9], ['triangle', 3, 0.35], ['sine', 1200, 0.10]], cut: [1500, 3200, 1500], attack: 0.045, release: 0.12, vibrato: 18, wet: 0.6 }); }
    bass(s, midi, t, long) { this.voice(s, { midi, t, long, vol: 0.17, waves: [['triangle', 0, 1], ['sawtooth', 0, 0.28]], cut: [900, 620, 260], attack: 0.006, release: 0.06, wet: 0 }); }
    pad(s, notes, t, long, vol) { for (const midi of notes) this.voice(s, { midi, t, long, vol, waves: [['sawtooth', -8, 0.5], ['sawtooth', 9, 0.5]], cut: [500, 1300, 600], attack: 0.35, release: 0.5, wet: 0.7 }); }
  };
})(globalThis.NP);
