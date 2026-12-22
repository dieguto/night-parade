// PROTOTYPE - NOT FOR PRODUCTION
// Música original, escrita em graus da escala menor. Cada fase tem um tema A e um B; o arranjo muda do caminho
// para o chefe (mais rápido, taiko, melodia em metal).
// Notação: 8 colcheias por compasso; 1 a 7 = grau; ' sobe oitava; , desce; # meio tom acima; - segura; . pausa.
(function (NP) {
  'use strict';
  const MINOR = [0, 2, 3, 5, 7, 8, 10];

  NP.themes = [
    { name: 'Lanterns, Going Out', root: 50, bpm: [128, 154],
      a: { chords: '6 7 1 1 6 7 1 5#', tune: ["1' - 3' - 2' 1' 6 -", "2' - - 1' 7 - 5 -", "1' - - 7 5 - 3 4", '5 - - - . 5 7 1\'', "3' - 4' - 3' 2' 1' -", "2' - 3' - 2' 7 5 -", "1' - - 2' 3' - 5' -", "2' - - - 7# - 5 -"] },
      b: { chords: '4 7 3 6 4 5# 1 1', tune: ["4' - 3' 4' 6' - 4' -", "5' - - 4' 3' 2' 7 -", "3' - 2' 3' 5' - 3' -", "1' - - - 1' 2' 3' -", "4' - 3' 4' 6' - 1'' -", "7#' - 5' - 2' - 5' -", "3' - 2' - 1' - 7 -", "1' - - - . . . ."] } },
    { name: 'The Quiet Under Snow', root: 47, bpm: [116, 150],
      a: { chords: '1 6 3 7 1 6 4 5#', tune: ["5' - - - 3' - 2' 1'", "6 - 1' - 3' - - -", "2' - 3' - 5' - 3' -", "2' - - - 7 - . .", "5' - - 6' 5' - 3' -", "1' - 3' - 6' - 5' -", "4' - 3' - 1' - 6 -", '7# - - - 2\' - - -'] },
      b: { chords: '6 7 1 3 6 7 5# 1', tune: ["6' 5' 3' - 1' - 3' -", "5' 4' 2' - 7 - 2' -", "3' 2' 1' - 5 - 1' -", "2' - 3' - 5' - 7' -", "1'' - 7' 6' 3' - 1' -", "7' - 5' - 4' - 2' -", "7#' - - 5' 2' - 7# -", "1' - - - - - . ."] } },
    { name: 'Regent of the Deep', root: 45, bpm: [138, 164],
      a: { chords: '1 1 6 7 1 1 4 5#', tune: ["1' 1' 5 1' 2' 3' 2' 1'", "5' - 3' - 1' - 5 -", "6 1' 3' - 1' 3' 6' -", "5' 4' 2' - 7 - 2' -", "1' 1' 5 1' 2' 3' 5' 3'", "7' - 5' - 3' - 1' -", "4' 6' 1'' - 6' - 4' -", "7#' - - 5' 2' 5' 7#' -"] },
      b: { chords: '6 7 1 5 6 7 1 1', tune: ["1'' - - 7' 6' - 3' -", "2' 4' 7' - 5' - 4' -", "3' - 5' - 1'' - 5' -", "7' - 5' - 2' - . -", "1'' - - 7' 6' - 1'' -", "2'' - 7' - 5' - 7' -", "1'' - 5' - 3' - 5' -", "1' - - - 1' 2' 3' 5'"] } },
    { name: 'Red Forge, Black Iron', root: 43, bpm: [146, 172],
      a: { chords: '1 7 6 5# 1 7 4 5#', tune: ["1' . 1' 3' - 2' 1' -", "7 . 7 2' - 1' 7 -", "6 . 6 1' - 3' 1' -", "2' - 7# - 5 - 7# 2'", "5' . 5' 3' - 2' 1' -", "4' . 4' 2' - 7 5 -", "4' 3' 4' - 6' - 4' -", "5' - - - 7#' - 2' -"] },
      b: { chords: '4 1 5# 1 6 3 4 5#', tune: ["6' - 4' - 1' 4' 6' -", "5' - 3' - 1' 3' 5' -", "7#' - 5' - 2' 5' 7#' -", "1'' - 5' - 3' - 1' -", "1'' - 6' - 3' 6' 1'' -", "7' - 5' - 3' 5' 7' -", "6' - 4' - 1' - 4' -", "5' - 7#' - 2'' - - -"] } },
    { name: 'A Mask on the Wall, a Night Without End', root: 49, bpm: [132, 160],
      a: { chords: '6 7 1 3 6 7 5# 1', tune: ["3' - - 2' 1' - 6 1'", "2' - - 3' 4' - 2' -", "3' - 5' - 1'' - 7' 5'", "7' - - 5' 3' - 2' -", "1'' - - 7' 6' - 5' 3'", "4' - 5' - 7' - 5' -", "7#' - 2'' - 7#' - 5' -", "1'' - - - 5' - 3' -"] },
      b: { chords: '6 7 1 1 4 5# 6 7', tune: ["6' - 1'' - 3'' - 1'' -", "2'' - - 7' 5' - 7' -", "1'' - 5' - 3' - 5' 1''", "3'' - - 2'' 1'' - 5' -", "4' - 6' - 1'' - 6' -", "7#' - - 2'' 7#' - 5' -", "1'' - 6' - 3' - 6' -", "2'' - 7' - 5' - 2'' -"] } },
  ];

  /** "3'#" -> semitons acima da tônica. */
  function pitch(token) {
    const m = /^([1-7])(#?)([',]*)(#?)$/.exec(token);
    if (!m) throw new Error(`nota inválida: ${token}`);
    const oct = [...m[3]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0);
    return MINOR[m[1] - 1] + (m[2] || m[4] ? 1 : 0) + 12 * oct;
  }

  /** Acorde: tríade sobre o grau; com # a terça sobe (dominante). */
  function chord(token) {
    const d = +token[0] - 1, n = [0, 2, 4].map(k => MINOR[(d + k) % 7] + (d + k >= 7 ? 12 : 0));
    if (token[1] === '#') n[1]++;
    return n;
  }

  /** Desdobra uma seção em eventos por colcheia. */
  function unroll(part) {
    const chords = part.chords.split(' ').map(chord), notes = [];
    part.tune.forEach((bar, b) => {
      const t = bar.split(/\s+/);
      if (t.length !== 8) throw new Error(`compasso com ${t.length} tempos: ${bar}`);
      t.forEach((x, i) => {
        if (x === '-') { if (notes.length) notes[notes.length - 1].long++; } else if (x !== '.') notes.push({ at: b * 8 + i, long: 1, pitch: pitch(x) });
      });
    });
    return { chords, notes, steps: part.tune.length * 8 };
  }

  NP.score = { pitch, chord, unroll };
})(globalThis.NP);
