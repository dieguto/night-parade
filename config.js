// PROTOTYPE - NOT FOR PRODUCTION
// Todos os números de jogo ficam aqui. Distâncias em unidades do campo (420 x 480), tempo em quadros de 1/60 s.
(function (NP) {
  'use strict';

  NP.config = {
    field: { w: 420, h: 480, margin: 40 },

    player: {
      fast: 4.3, slow: 1.85,       // velocidade solta e com foco
      hit: 1.9, graze: 17,         // raio do coração e raio de raspão
      startLives: 3, startBombs: 3, maxLives: 8, maxBombs: 8,
      deathWindow: 9,              // quadros para a bomba salvar depois do toque
      respawn: 50, shield: 200,    // volta e invencibilidade
      collectLine: 125,            // acima desta altura todos os itens vêm
      magnet: 26, magnetSlow: 52,
      powerMax: 4, powerItem: 0.05, powerLoss: 0.6,
      volley: 4,                   // quadros entre rajadas
      needle: 11, seal: 5.2, lance: 6.4, // dano: agulha central, selo teleguiado, lança do foco
    },

    bomb: { long: 210, shield: 270, damage: 17, radius: 40 },

    score: {
      graze: 500, pointBase: 10000, pointPerGraze: 25, star: 200, enemy: 1000,
      spell: 1000000, spellStage: 500000, clearLife: 1000000,
      extends: [4e6, 10e6, 20e6, 35e6, 55e6],
    },

    /** count multiplica a densidade, speed a velocidade, rest o tempo entre rajadas, hp a vida dos chefes. */
    difficulties: [
      { id: 'easy', name: 'Easy', note: 'Room to breathe. Learn the patterns.', count: 0.62, speed: 0.78, rest: 1.35, hp: 0.8 },
      { id: 'normal', name: 'Normal', note: 'The parade as it was meant to be seen.', count: 0.95, speed: 0.92, rest: 1.05, hp: 1 },
      { id: 'hard', name: 'Hard', note: 'For those who already read bullets.', count: 1.35, speed: 1.02, rest: 0.88, hp: 1.05 },
      { id: 'lunatic', name: 'Lunatic', note: 'The sky closes.', count: 1.8, speed: 1.1, rest: 0.72, hp: 1.1 },
    ],

    /** Cada fase aperta mais que a anterior, além do desenho próprio dela (fração a mais por fase). */
    ramp: { count: 0.08, speed: 0.012 },
    bossHp: 1.3,

    /** size: meia largura do desenho; r: raio que machuca; turn: gira com o rumo; layer: ordem (maior embaixo). */
    bullets: {
      pearl:     { cell: 0, size: 6.6, r: 2.6, layer: 6 },
      orb:       { cell: 1, size: 11, r: 5.2, layer: 3 },
      moon:      { cell: 2, size: 26, r: 14.5, layer: 0 },
      bubble:    { cell: 3, size: 15, r: 7.4, layer: 2 },
      rice:      { cell: 4, size: 8.2, r: 2.3, turn: true, layer: 7 },
      shard:     { cell: 5, size: 9.6, r: 2.4, turn: true, layer: 6 },
      petal:     { cell: 6, size: 8.6, r: 2.7, turn: true, layer: 6 },
      talisman:  { cell: 7, size: 9, r: 2.9, turn: true, layer: 5 },
      star:      { cell: 8, size: 9, r: 3, spin: 0.05, layer: 5 },
      ember:     { cell: 9, size: 9.6, r: 2.8, turn: true, layer: 5 },
      kunai:     { cell: 10, size: 10, r: 2.5, turn: true, layer: 5 },
      butterfly: { cell: 11, size: 15, r: 4, turn: true, layer: 2 },
      drop:      { cell: 12, size: 8.6, r: 2.6, turn: true, layer: 6 },
    },

    /** Cores em luz linear. */
    colors: {
      red: [1, 0.05, 0.05], orange: [1, 0.24, 0.02], amber: [1, 0.55, 0.06], green: [0.09, 0.85, 0.22],
      teal: [0.02, 0.8, 0.62], azure: [0.05, 0.5, 1], blue: [0.07, 0.14, 1], violet: [0.42, 0.09, 1],
      magenta: [1, 0.06, 0.5], rose: [1, 0.24, 0.42], white: [0.75, 0.82, 0.95],
    },

    enemies: {
      lantern: { model: 0, size: 17, r: 13, hp: 60 },
      doll:    { model: 1, size: 16, r: 11, hp: 34 },
      bell:    { model: 2, size: 16, r: 13, hp: 130 },
      shrine:  { model: 3, size: 34, r: 24, hp: 1500 },
    },

    limits: { bullets: 6000, shots: 400, items: 1600 },
  };
})(globalThis.NP);
