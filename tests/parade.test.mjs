// PROTOTYPE - NOT FOR PRODUCTION
// A promessa do jogo: cinco fases que terminam, cada uma mais difícil que a anterior, sem estourar limites.
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import test from 'node:test';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { NP, ride } from './load.mjs';

if (!isMainThread) {
  parentPort.postMessage(workerData.map(j => { const r = ride(j.stage, j.level, { seed: j.seed, skill: 0.5 }); return { ...j, hits: r.hits, cleared: r.cleared, peak: r.peak, log: r.log }; }));
} else {
  test('cinco fases, cada chefe com mais cartões que o anterior ou igual', () => {
    assert.equal(NP.stages.length, 5);
    const cards = NP.stages.map(s => s.boss.phases.filter(p => p.spell).length);
    cards.forEach((n, i) => i && assert.ok(n >= cards[i - 1], cards.join()));
    const hp = NP.stages.map(s => s.boss.phases.reduce((a, p) => a + p.hp, 0));
    hp.forEach((n, i) => i && assert.ok(n > hp[i - 1]));
  });
  test('todas as fases terminam nos quatro níveis e a dificuldade sobe', async () => {
    const jobs = [];
    for (const level of [0, 1, 2, 3]) for (let stage = 1; stage <= 5; stage++) for (const seed of [3, 11, 29, 47]) jobs.push({ stage, level, seed });
    const n = Math.max(2, Math.floor(availableParallelism() / 2)), hands = Array.from({ length: n }, () => []);
    jobs.sort((a, b) => b.stage - a.stage).forEach((j, i) => hands[i % n].push(j));
    const all = (await Promise.all(hands.map(h => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: h }); w.on('message', ok); w.on('error', no); })))).flat();
    for (const r of all) { assert.ok(r.cleared, `fase ${r.stage} nível ${r.level} não terminou`); assert.ok(r.peak < NP.config.limits.bullets * 0.8, `pico ${r.peak}`); }
    const sum = f => all.filter(f).reduce((a, r) => a + r.hits, 0);
    // Em cada nível, ou somando os níveis: a fase seguinte toca mais o piloto.
    const byStage = [1, 2, 3, 4, 5].map(s => sum(r => r.stage === s)), byLevel = [0, 1, 2, 3].map(l => sum(r => r.level === l));
    byStage.forEach((h, i) => i && assert.ok(h > byStage[i - 1], 'por fase: ' + byStage)); byLevel.forEach((h, i) => i && assert.ok(h > byLevel[i - 1], 'por nível: ' + byLevel));
    for (const l of [2, 3]) { const row = [1, 2, 3, 4, 5].map(s => sum(r => r.level === l && r.stage === s)); row.forEach((h, i) => i && assert.ok(h > row[i - 1], `nível ${l}: ${row}`)); }
    console.log('toques no piloto por fase', byStage.join(' '), '| por nível', byLevel.join(' '));
  });
}
