// PROTOTYPE - NOT FOR PRODUCTION
// Telas: título, dificuldade, treino, ajustes, controles, pausa e fim. Uma pilha de listas operada por tecla, mouse ou dedo.
(function (NP) {
  'use strict';

  NP.Menu = class Menu {
    /** @param {HTMLElement} root @param {object} actions o que os itens fazem no jogo */
    constructor(root, actions) {
      this.root = root; this.act = actions; this.stack = []; this.at = 0; this.items = [];
      root.addEventListener('click', e => {
        const li = e.target.closest('[data-i]');
        if (!li) return;
        this.at = +li.dataset.i;
        this.choose(e.offsetX < li.offsetWidth / 2 ? -1 : 1, true);
      });
      root.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== this.at) { this.at = +li.dataset.i; this.mark(); } });
    }

    get open() { return this.stack.length > 0; }

    screens() {
      const a = this.act, D = NP.config.difficulties, S = a.settings;
      const level = (go) => D.map((d, i) => ({ label: d.name, note: d.note + (a.best(i) ? `  Best ${a.best(i).toLocaleString('en-US')}` : ''), go: () => go(i) }));
      const bar = v => `${Math.round(v * 100)}%`;
      const slide = (label, key, note) => ({ label, note, value: () => bar(S[key]), turn: d => { S[key] = Math.min(1, Math.max(0, Math.round((S[key] + d * 0.1) * 10) / 10)); a.apply(); } });
      return {
        title: { title: 'Night Parade', sub: 'Five masks stand between dusk and morning', big: true, at: 0, items: [
          { label: 'Start', go: () => this.push('level') }, { label: 'Practice', go: () => this.push('practice') }, { label: 'How to play', go: () => this.push('help') }, { label: 'Settings', go: () => this.push('settings') }] },
        level: { title: 'Difficulty', at: 1, items: level(i => a.start(i, 1, false)) },
        practice: { title: 'Practice', sub: 'One stage, full power', at: 0, items: NP.stages.map((s, i) => ({ label: `${i + 1}  ${s.name}`, note: `${s.hour}. ${s.boss.name}, ${s.boss.title}`, go: () => { this.stage = i + 1; this.push('practiceLevel'); } })) },
        practiceLevel: { title: 'Difficulty', at: 1, items: level(i => a.start(i, this.stage, true)) },
        settings: { title: 'Settings', at: 0, items: [
          slide('Music', 'music'), slide('Effects', 'sound'),
          { label: 'Screen shake', note: 'Off also softens flashes and shockwaves', value: () => (S.calm ? 'Off' : 'On'), turn: () => { S.calm = !S.calm; a.apply(); } },
          { label: 'Landscape detail', note: 'Lower it if the game does not hold 60 frames', value: () => ['Low', 'Medium', 'High'][S.detail], turn: d => { S.detail = (S.detail + d + 3) % 3; a.apply(); } },
          { label: 'Back', go: () => this.pop() }] },
        help: { title: 'How to play', at: 0, html: `<dl><dt>Arrows or WASD</dt><dd>Move</dd><dt>Z, J or Space</dt><dd>Shoot. Hold it down.</dd><dt>Shift</dt><dd>Focus: slow, precise, and it shows your heart. Only the white dot can be hit.</dd><dt>X or K</dt><dd>Bomb: clears bullets. It also saves you in the instant after a hit.</dd><dt>Esc</dt><dd>Pause</dd><dt>Touch</dt><dd>Drag to move, second finger to focus, button for the bomb.</dd></dl><p>Pass close to bullets to graze: every graze raises the value of coins. Fly to the top of the field to call every item. Beat a spell card without being hit or bombing to capture its bonus.</p>`, items: [{ label: 'Back', go: () => this.pop() }] },
        pause: { title: 'Paused', at: 0, items: [{ label: 'Resume', go: () => a.resume() }, { label: 'Settings', go: () => this.push('settings') }, { label: 'Restart stage', go: () => a.retry() }, { label: 'Quit to title', go: () => a.quit() }] },
        over: { title: 'The night goes on', sub: () => a.summary(), at: 0, items: [{ label: 'Continue from this stage', note: 'Score returns to zero', go: () => a.retry() }, { label: 'Quit to title', go: () => a.quit() }] },
        won: { title: 'Morning', sub: () => a.summary(), big: true, at: 0, items: [{ label: 'Back to title', go: () => a.quit() }] },
      };
    }

    show(name) { this.stack = []; this.lock = name === 'over' || name === 'won' ? performance.now() + 700 : 0; this.push(name, true); }
    push(name, quiet) { this.stack.push({ name, back: this.at }); const s = this.screens()[name]; this.at = s.at || 0; this.render(); if (!quiet) this.act.sound('accept'); }
    pop() { if (this.stack.length < 2) return; const { back } = this.stack.pop(); this.at = back; this.render(); this.act.sound('back'); }
    close() { this.stack = []; this.root.innerHTML = ''; this.root.className = ''; }

    render() {
      const { name } = this.stack[this.stack.length - 1], s = this.screens()[name];
      this.items = s.items;
      this.root.className = `on ${s.big ? 'big' : ''} ${name}`;
      const sub = typeof s.sub === 'function' ? s.sub() : s.sub;
      this.root.innerHTML = `<div class="panel"><h1>${s.title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}${s.html || ''}<ul role="menu">${s.items.map((it, i) => `<li data-i="${i}" role="menuitem"><span>${it.label}</span>${it.value ? `<b>${it.value()}</b>` : ''}</li>`).join('')}</ul><p class="note"></p></div>`;
      this.mark();
    }

    mark() {
      this.root.querySelectorAll('li').forEach((li, i) => li.classList.toggle('at', i === this.at));
      const n = this.root.querySelector('.note');
      if (n) n.textContent = this.items[this.at].note || '';
    }

    choose(dir, click) {
      const it = this.items[this.at];
      if (it.turn) { it.turn(click ? dir : 1); this.render(); this.act.sound('move'); return; }
      this.act.sound('accept');
      it.go();
    }

    /** Teclas, uma vez por quadro. */
    update(input) {
      if (!this.open) return;
      // Quem estava segurando o tiro quando a tela apareceu não escolhe nada sem querer.
      if (performance.now() < this.lock) { input.flush(); return; }
      const n = this.items.length;
      if (input.take('up')) { this.at = (this.at + n - 1) % n; this.mark(); this.act.sound('move'); }
      if (input.take('down')) { this.at = (this.at + 1) % n; this.mark(); this.act.sound('move'); }
      for (const [k, d] of [['left', -1], ['right', 1]]) if (input.take(k) && this.items[this.at].turn) { this.items[this.at].turn(d); this.render(); this.act.sound('move'); }
      if (input.take('shoot') || input.take('accept')) { this.choose(1); input.flush(); return; }
      if (input.take('bomb') || input.take('pause')) {
        if (this.stack.length > 1) this.pop(); else if (this.stack.length && this.stack[0].name === 'pause') this.act.resume();
        input.flush();
      }
    }
  };
})(globalThis.NP);
