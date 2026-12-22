// PROTOTYPE - NOT FOR PRODUCTION
// Regras do estilo: raspão, coração pequeno, bomba salvadora, cartões, itens, força e morte.
import assert from 'node:assert/strict';
import test from 'node:test';
import { NP } from './load.mjs';
const { config: C } = NP, still = { x: 0, y: 0, shoot: false, focus: false, bomb: false };

/** Mundo vazio: sem roteiro de fase e com o jogador vulnerável. */
function lab(opt) {
  const w = new NP.World({ difficulty: 1, ...opt });
  w.scope.end(); w.scope = new NP.Scope(); w.scripts.tasks.length = 0; w.player.shield = 0; w.events.length = 0;
  return w;
}
const shot = (w, dx, dy = 0, more = {}) => w.bullets.fire({ x: w.player.x + dx, y: w.player.y + dy, a: 0, v: 0, kind: 'pearl', color: 'red', warm: 0, ...more });
const run = (w, n, input = still) => { for (let i = 0; i < n; i++) w.step(input); };
const seen = (w, type) => w.events.some(e => e.type === type);

test('passar perto raspa uma vez só e não mata', () => {
  const w = lab(); shot(w, C.bullets.pearl.r + C.player.hit + 3); run(w, 30);
  assert.equal(w.graze, 1); assert.equal(w.deaths, 0); assert.equal(w.score, C.score.graze);
});
test('só o coração morre, e a morte custa vida e força', () => {
  const w = lab(); w.player.power = 3; const lives = w.player.lives; shot(w, 1); run(w, C.player.deathWindow + 2);
  assert.equal(w.deaths, 1); assert.equal(w.player.lives, lives - 1); assert.equal(w.player.power, 3 - C.player.powerLoss);
});
test('projétil surgindo ainda não machuca', () => {
  const w = lab(); shot(w, 0, 0, { warm: 20, life: 15 }); run(w, 20); assert.equal(w.deaths, 0);
});
test('bomba dentro da janela salva a vida; fora dela não', () => {
  const w = lab(); shot(w, 0); run(w, 4); assert.ok(w.player.dying > 0);
  w.step({ ...still, bomb: true }); run(w, 30);
  assert.equal(w.deaths, 0); assert.equal(w.player.bombs, C.player.startBombs - 1); assert.ok(w.player.safe);
});
test('foco anda mais devagar', () => {
  const a = lab(), b = lab(); run(a, 10, { ...still, x: 1 }); run(b, 10, { ...still, x: 1, focus: true });
  assert.ok(a.player.x - C.field.w / 2 > 2 * (b.player.x - C.field.w / 2));
});
test('subir ao topo chama os itens', () => {
  const w = lab(); w.items.drop('point', 60, 300); w.player.y = C.player.collectLine - 10; run(w, 90);
  assert.equal(w.points, 1); assert.equal(w.items.pool.size, 0);
});
test('sem vidas a partida acaba e o mundo para', () => {
  const w = lab(); w.player.lives = 0; shot(w, 0); run(w, 20); assert.ok(w.over); const t = w.time; run(w, 5); assert.equal(w.time, t);
});

/** Chefe com um cartão só. */
function duel(w, phase) {
  const b = w.boss = new NP.Boss(w, { name: 'x', title: '', mask: 0, phases: [{ spell: 'S', hp: 100, time: 5, run: function* (h) { while (true) { h.ring('orb', 'red', 8, 0, 1); yield 20; } }, ...phase }] });
  b.x = 210; b.y = 100; b.begin(); return b;
}
test('cartão vencido sem toque nem bomba paga o bônus e limpa a tela', () => {
  const w = lab(), b = duel(w); run(w, 140); assert.ok(w.bullets.pool.size > 0);
  const before = w.score; b.hurt(1e6); assert.equal(w.captures, 1); assert.ok(w.score - before > C.score.spell * 0.35); run(w, 1); assert.equal(w.bullets.pool.size, 0); assert.ok(b.dead);
});
test('bombar perde a captura', () => { const w = lab(), b = duel(w); run(w, 60); w.step({ ...still, bomb: true }); b.hurt(1e6); assert.equal(w.captures, 0); });
test('tempo esgotado passa o cartão sem captura', () => { const w = lab(), b = duel(w); w.player.shield = 1e6; run(w, 60 * 7); assert.ok(b.dead); assert.equal(w.captures, 0); });
test('feixe avisa antes de machucar', () => {
  const w = lab(); w.lasers.beam({ x: w.player.x, y: 0, a: Math.PI / 2, color: 'red', warn: 30, hold: 40 }); run(w, 28); assert.equal(w.deaths + w.player.dying, 0); run(w, 25); assert.equal(w.deaths, 1);
});
test('a mesma semente dá a mesma partida', () => {
  const go = () => { const w = new NP.World({ stage: 2, seed: 5 }); run(w, 1500, { ...still, shoot: true }); return [w.score, w.graze, w.bullets.pool.size, w.player.power, w.deaths].join(); }; assert.equal(go(), go());
});
test('fala não deixa bombar nem atirar, e o tiro passa a linha', () => {
  const w = lab(); w.talk = { lines: [['boss', 'a'], ['hero', 'b']], at: 0, age: 0, held: true }; const go = { ...still, shoot: true, bomb: true };
  run(w, 5, go); assert.equal(w.shots.pool.size, 0); assert.equal(w.player.bombs, C.player.startBombs); run(w, 15); run(w, 1, go); assert.equal(w.talk.at, 1); run(w, 15); run(w, 1, go); assert.equal(w.talk, null);
});
