// PROTOTYPE - NOT FOR PRODUCTION
// Instrumentos: texto fino nas margens, vida do chefe e o nome do cartão. Só escreve no DOM quando o valor muda.
(function (NP) {
  'use strict';
  const F = NP.config.field, P = NP.config.player;
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
  const num = n => Math.floor(n).toLocaleString('en-US');

  NP.Hud = class Hud {
    constructor(root) {
      this.root = root; this.cache = new Map(); this.shown = 0; this.until = 0; this.clock = 0;
      this.left = el('side left', '<p class="hour"></p><h2></h2><p class="level"></p>');
      this.right = el('side right', ['Score', 'Best', 'Lives', 'Bombs', 'Power', 'Graze', 'Value'].map(k => `<div class="row ${k.toLowerCase()}"><span>${k}</span><b></b></div>`).join('') + '<div class="gauge"><i></i></div>');
      this.field = el('field', '<div class="boss"><div class="life"><i></i></div><span class="who"></span><span class="left-spells"></span><span class="clock"></span></div><div class="card"><b></b><small></small></div><div class="banner"><p></p><h1></h1><small></small></div><div class="mark"></div><div class="talk"><small></small><p></p><em></em></div><div class="notice"></div>');
      root.append(this.left, this.right, this.field);
      this.q = {};
      const find = (k, base, sel) => { this.q[k] = base.querySelector(sel); };
      for (const k of ['score', 'best', 'lives', 'bombs', 'power', 'graze', 'value']) find(k, this.right, `.${k} b`);
      find('gauge', this.right, '.gauge i'); find('hour', this.left, '.hour'); find('stage', this.left, 'h2'); find('level', this.left, '.level');
      for (const [k, s] of Object.entries({ boss: '.boss', life: '.life i', who: '.who', spells: '.left-spells', clock: '.clock', card: '.card', cardName: '.card b', cardBonus: '.card small', banner: '.banner', bTop: '.banner p', bMain: '.banner h1', bSub: '.banner small', mark: '.mark', talk: '.talk', tWho: '.talk small', tText: '.talk p', tHint: '.talk em', notice: '.notice' })) find(k, this.field, s);
    }

    text(k, v) { if (this.cache.get(k) !== v) { this.cache.set(k, v); this.q[k].textContent = v; } }
    flag(k, name, on) { const id = k + '.' + name; if (this.cache.get(id) !== on) { this.cache.set(id, on); this.q[k].classList.toggle(name, on); } }
    style(k, prop, v) { const id = k + ':' + prop; if (this.cache.get(id) !== v) { this.cache.set(id, v); this.q[k].style.setProperty(prop, v); } }

    layout(rect) {
      const c = rect.css, key = `${c.x}|${c.y}|${c.w}|${c.h}`;
      if (key === this.key) return;
      this.key = key;
      this.root.classList.toggle('tall', rect.tall);
      Object.assign(this.field.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' });
      this.root.style.setProperty('--side', Math.max(0, c.x) + 'px');
      this.root.style.setProperty('--u', c.w / F.w + 'px');
      this.root.style.setProperty('--top', c.y + 'px');
    }

    banner(top, main, sub, frames = 190) { this.text('bTop', top); this.text('bMain', main); this.text('bSub', sub); this.bannerUntil = this.clock + frames; }
    notice(text, frames = 130) { this.text('notice', text); this.noticeUntil = this.clock + frames; }

    react(e, w) {
      if (e.type === 'stage') this.banner(`Stage ${w.stage}  ·  ${e.data.hour}`, e.data.name, NP.themes[e.data.theme].name);
      if (e.type === 'arrive') this.arrive = e.data;
      if (e.type === 'battle') this.banner(e.data.title, e.data.name, '', 110);
      if (e.type === 'spell') this.cardAt = this.clock;
      if (e.type === 'spellend') this.notice(e.data.caught ? `Spell captured  +${num(e.data.bonus)}` : 'Bonus lost');
      if (e.type === 'powerup' && w.player.power >= P.powerMax) this.notice('Full power');
      if (e.type === 'extend') this.notice('Extra life');
      if (e.type === 'clear') this.banner('Stage clear', num(NP.config.score.clearLife * w.stage), w.def.boss.name + ' lets you pass', 170);
    }

    update(w, best, touch) {
      this.clock++;
      const p = w.player, b = w.boss;
      this.shown += (w.score - this.shown) * 0.25;
      if (w.score - this.shown < 9) this.shown = w.score;
      this.text('score', num(this.shown)); this.text('best', num(Math.max(best, w.score)));
      this.text('lives', p.lives ? '●'.repeat(p.lives) : '–'); this.text('bombs', p.bombs ? '◆'.repeat(p.bombs) : '–');
      this.text('power', `${p.power.toFixed(2)} / ${P.powerMax.toFixed(2)}`); this.style('gauge', 'width', `${Math.round(p.power / P.powerMax * 100)}%`);
      this.text('graze', num(w.graze)); this.text('value', num(w.pointValue));
      this.text('hour', `Stage ${w.stage}  ·  ${w.def.hour}`); this.text('stage', w.def.name); this.text('level', w.rank.name + (w.practice ? '  ·  Practice' : ''));
      const fight = !!b && b.ready && !b.dead;
      this.flag('boss', 'on', fight); this.flag('mark', 'on', fight); this.flag('card', 'on', fight && !!b.spell && !b.rest);
      if (fight) {
        this.style('life', 'transform', `scaleX(${b.rest ? 0 : b.phase && b.phase.survive ? 1 : Math.max(0, Math.round(b.hp / b.hpMax * 500) / 500)})`);
        const sec = Math.max(0, b.rest ? 0 : b.time / 60);
        this.text('who', b.name); this.text('spells', '★'.repeat(b.spellsLeft)); this.text('clock', b.rest ? '' : sec.toFixed(sec < 10 ? 2 : 0)); this.flag('clock', 'hurry', !b.rest && sec < 10);
        this.style('mark', 'left', `${Math.round(b.x / F.w * 1000) / 10}%`);
        if (b.spell) { this.text('cardName', b.spell.spell); this.text('cardBonus', b.failed ? 'Bonus failed' : `Bonus ${num(Math.round(b.bonus / 10) * 10)}`); this.flag('card', 'big', this.clock - this.cardAt < 48); }
        this.style('boss', 'opacity', p.y < 60 ? '0.35' : '1');
      }
      this.flag('banner', 'on', this.clock < (this.bannerUntil || 0)); this.flag('notice', 'on', this.clock < (this.noticeUntil || 0));
      this.flag('talk', 'on', !!w.talk);
      if (w.talk) {
        const [who, line] = w.talk.lines[w.talk.at];
        this.text('tWho', who === 'hero' ? 'Suzu, the wanderer' : b ? b.name : ''); this.text('tText', line); this.text('tHint', touch ? 'Tap' : 'Z'); this.flag('talk', 'hero', who === 'hero');
      }
    }

    reset() { this.shown = 0; this.bannerUntil = this.noticeUntil = 0; }
    show(on) { this.root.classList.toggle('on', on); }
  };
})(globalThis.NP);
