// PROTOTYPE - NOT FOR PRODUCTION
// Lista de objetos reaproveitados: numa tela com milhares de projéteis o coletor de lixo não pode trabalhar.
(function (NP) {
  'use strict';

  /** Vetor denso de tamanho fixo. Os vivos ocupam [0, size); quem morre troca de lugar com o último. */
  NP.Pool = class Pool {
    constructor(limit, make) {
      this.items = Array.from({ length: limit }, make);
      this.size = 0;
    }

    /** Próximo objeto livre, ou null com a lista cheia. Quem chama preenche todos os campos. */
    take() { return this.size < this.items.length ? this.items[this.size++] : null; }

    /** Passa por todos; `keep` devolve false para o objeto sair. Objetos criados durante a passada também são vistos. */
    sweep(keep) {
      const a = this.items;
      for (let i = 0; i < this.size;) {
        if (keep(a[i])) { i++; continue; }
        const last = --this.size, dead = a[i];
        a[i] = a[last];
        a[last] = dead;
      }
    }

    each(visit) {
      for (let i = 0; i < this.size; i++) visit(this.items[i]);
    }

    clear() { this.size = 0; }
  };
})(globalThis.NP);
