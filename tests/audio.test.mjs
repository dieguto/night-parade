// PROTOTYPE - NOT FOR PRODUCTION
// O som é calculado: dá para conferir sem ouvir que nada estoura, some ou sai da partitura.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { NP } from './load.mjs';
for (const f of ['dsp', 'themes']) vm.runInThisContext(readFileSync(new URL(`../js/audio/${f}.js`, import.meta.url), 'utf8'), { filename: f });
const RATE = 24000, { dsp, score } = NP;
const check = (name, y) => { let top = 0, sum = 0; for (const v of y) { assert.ok(Number.isFinite(v), name); top = Math.max(top, Math.abs(v)); sum += v; } assert.ok(top > 0.2 && top <= 1, `${name}: pico ${top}`); assert.ok(Math.abs(sum / y.length) < 0.06, `${name}: fora do centro ${sum / y.length}`); assert.ok(Math.abs(y[y.length - 1]) < 0.02, `${name}: corta no fim`); };
test('efeitos, tambores e instrumentos soam limpos', () => { for (const g of ['sfx', 'drums']) for (const k in dsp[g]) check(k, dsp[g][k](RATE)); check('koto', dsp.koto(RATE)); check('piano', dsp.piano(RATE)); });
test('as cinco músicas têm compassos certos e pousam no acorde', () => {
  assert.equal(NP.themes.length, 5);
  for (const T of NP.themes) for (const k of ['a', 'b']) {
    const p = score.unroll(T[k]); assert.equal(p.chords.length * 8, p.steps, T.name);
    const strong = p.notes.filter(n => n.at % 8 === 0), fit = strong.filter(n => p.chords[n.at / 8].some(c => (c - n.pitch) % 12 === 0));
    assert.ok(fit.length >= strong.length * 0.6, `${T.name} ${k}: só ${fit.length} de ${strong.length} notas fortes no acorde`);
  }
});
