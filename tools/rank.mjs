// PROTOTYPE - NOT FOR PRODUCTION
// Mede a dificuldade com o piloto, uma tarefa por núcleo: node tools/rank.mjs [habilidade] [nível para detalhar]
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

const NAMES = ['Easy', 'Normal', 'Hard', 'Lunatic'], SEEDS = [3, 11, 29, 47];

if (!isMainThread) {
  const { ride } = await import('../tests/load.mjs');
  parentPort.on('message', j => {
    const { world, ...r } = ride(j.stage, j.level, { seed: j.seed, skill: j.skill });
    parentPort.postMessage({ ...j, ...r });
  });
} else {
  const skill = +(process.argv[2] || 0.5), detail = process.argv[3];
  const jobs = [], done = [];
  for (const level of detail ? [+detail] : [0, 1, 2, 3]) for (let stage = 5; stage >= 1; stage--) for (const seed of SEEDS) jobs.push({ stage, level, seed, skill });
  await Promise.all(Array.from({ length: Math.max(2, Math.floor(availableParallelism() * 0.6)) }, () => new Promise(end => {
    const w = new Worker(new URL(import.meta.url));
    const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate().then(end); };
    w.on('message', r => { done.push(r); next(); });
    w.on('error', e => { console.error(e); end(); });
    next();
  })));
  for (const [level, name] of NAMES.entries()) {
    const row = [];
    for (let s = 1; s <= 5; s++) {
      const g = done.filter(r => r.level === level && r.stage === s);
      if (!g.length) continue;
      const mean = k => g.reduce((a, r) => a + r[k], 0) / g.length;
      row.push(`${mean('hits').toFixed(1)}x ${mean('seconds').toFixed(0)}s pico ${Math.max(...g.map(r => r.peak))}${g.every(r => r.cleared) ? '' : ' NÃO TERMINOU'}`);
      if (detail) console.log(`fase ${s}` + g[0].log.map((l, i) => `\n   ${(g.reduce((a, r) => a + (r.log[i]?.hits || 0), 0) / g.length).toFixed(1)}x ${l.sec}s ${l.name}`).join(''));
    }
    if (row.length) console.log(name.padEnd(8), row.join(' | '));
  }
}
