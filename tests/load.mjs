// PROTOTYPE - NOT FOR PRODUCTION
// Carrega as regras do jogo no Node, na mesma ordem da página.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const run = f => vm.runInThisContext(readFileSync(new URL(f, root), 'utf8'), { filename: f });
for (const f of ['js/core/core.js', 'config.js', 'js/manifest.js']) run(f);
for (const f of globalThis.NP.manifest.sim) run(`js/${f}.js`);
export const NP = globalThis.NP;

/** Joga uma fase com o piloto. Vidas sem fim, sem bombas: conta quantas vezes ele é tocado. */
export function ride(stage, difficulty, { seed = 7, skill = 1, limit = 60 * 60 * 9 } = {}) {
  const w = new NP.World({ stage, difficulty, seed, practice: true });
  const pilot = new NP.Pilot(w, skill), log = [];
  w.player.power = Math.min(4, 1 + stage);
  let peak = 0, phaseHits = 0, name = 'cortejo', from = 0;
  while (!w.cleared && w.time < limit) {
    w.player.lives = 5;
    w.step(pilot.think());
    peak = Math.max(peak, w.bullets.pool.size);
    for (const e of w.events) {
      if (e.type === 'death') phaseHits++;
      if (['battle', 'spell', 'break', 'bossdown'].includes(e.type)) {
        log.push({ name, hits: phaseHits, sec: Math.round((w.time - from) / 60) });
        phaseHits = 0; from = w.time;
        name = e.type === 'spell' ? e.data.spell : 'ataque ' + (w.boss ? w.boss.index + 1 : '');
      }
    }
    w.events.length = 0;
  }
  return { world: w, hits: w.deaths, cleared: w.cleared, seconds: Math.round(w.time / 60), peak, graze: w.graze, log };
}
