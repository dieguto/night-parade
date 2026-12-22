// PROTOTYPE - NOT FOR PRODUCTION
// Roteiros: cada padrão é uma função geradora que faz `yield n` para esperar n quadros. É o que deixa um cartão
// de feitiço ser lido de cima para baixo, como uma partitura, em vez de virar uma máquina de estados.
(function (NP) {
  'use strict';

  /** Um grupo de roteiros que morre junto: um cartão, um inimigo, a fase. */
  NP.Scope = class Scope {
    constructor(parent = null) {
      this.parent = parent;
      this.open = true;
    }
    get alive() { return this.open && (!this.parent || this.parent.alive); }
    end() { this.open = false; }
  };

  NP.Scripts = class Scripts {
    constructor() { this.tasks = []; }

    /** Põe um gerador para rodar dentro de um grupo. */
    run(scope, gen) {
      const task = { scope, gen, wait: 0, done: false };
      this.tasks.push(task);
      return task;
    }

    step() {
      const list = this.tasks;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (!t.scope.alive) { t.done = true; continue; }
        if (--t.wait > 0) continue;
        const r = t.gen.next();
        if (r.done) t.done = true;
        else t.wait = Math.max(1, Math.round(r.value || 1));
      }
      let n = 0;
      for (const t of list) if (!t.done) list[n++] = t;
      list.length = n;
    }
  };
})(globalThis.NP);
