// PROTOTYPE - NOT FOR PRODUCTION
// Teclado, controle e dedo viram a mesma entrada: direção, tiro, foco e bomba.
(function (NP) {
  'use strict';

  const KEYS = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
    KeyZ: 'shoot', Space: 'shoot', KeyJ: 'shoot', Enter: 'accept', KeyX: 'bomb', KeyK: 'bomb', ShiftLeft: 'focus', ShiftRight: 'focus', Escape: 'pause', KeyP: 'pause',
  };
  const PAD = { 0: 'shoot', 1: 'bomb', 2: 'bomb', 4: 'focus', 5: 'focus', 7: 'focus', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

  NP.Input = class Input {
    constructor(canvas) {
      this.held = {}; this.pressed = new Set(); this.pad = {}; this.touch = null; this.drag = { x: 0, y: 0 }; this.fingers = 0; this.scale = 1;
      this.mode = 'keys';
      addEventListener('keydown', e => {
        const k = KEYS[e.code];
        if (!k) return;
        if (!(e.target.matches && e.target.matches('input'))) e.preventDefault();
        if (!e.repeat) this.pressed.add(k);
        this.held[k] = true; this.mode = 'keys';
      });
      addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) this.held[k] = false; });
      addEventListener('blur', () => { this.held = {}; });
      const move = e => {
        for (const t of e.changedTouches) {
          if (this.touch && t.identifier === this.touch.id) {
            this.drag.x += t.clientX - this.touch.x; this.drag.y += t.clientY - this.touch.y;
            this.touch.x = t.clientX; this.touch.y = t.clientY;
          }
        }
        e.preventDefault();
      };
      canvas.addEventListener('touchstart', e => {
        this.mode = 'touch'; this.fingers = e.touches.length;
        const t = e.changedTouches[0];
        if (!this.touch) this.touch = { id: t.identifier, x: t.clientX, y: t.clientY };
        e.preventDefault();
      }, { passive: false });
      canvas.addEventListener('touchmove', move, { passive: false });
      const end = e => { this.fingers = e.touches.length; for (const t of e.changedTouches) if (this.touch && t.identifier === this.touch.id) this.touch = null; };
      canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
    }

    /** Lê o controle. Chamar uma vez por quadro de tela. */
    poll() {
      const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p && p.connected), now = {};
      if (g) {
        for (const i in PAD) if (g.buttons[i] && g.buttons[i].pressed) now[PAD[i]] = true;
        const [x, y] = g.axes;
        this.stick = Math.hypot(x, y) > 0.22 ? [x, y] : null;
        if (y < -0.6) now.menuUp = true; if (y > 0.6) now.menuDown = true;
        for (const k in now) if (!this.pad[k]) this.pressed.add(k === 'menuUp' ? 'up' : k === 'menuDown' ? 'down' : k);
      } else this.stick = null;
      this.pad = now;
    }

    /** Foi apertado desde a última pergunta? */
    take(name) { return this.pressed.delete(name); }

    down(name) { return !!(this.held[name] || this.pad[name]); }

    /** Entrada de um passo de jogo. O arrasto do dedo é consumido aqui. */
    frame() {
      const { drag, scale } = this, out = {
        x: (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0), y: (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0),
        shoot: this.down('shoot') || (this.mode === 'touch' && !!this.touch), focus: this.down('focus') || this.fingers > 1, bomb: this.take('bomb'),
      };
      if (this.stick && !out.x && !out.y) { out.x = this.stick[0]; out.y = this.stick[1]; }
      if (this.mode === 'touch' && (drag.x || drag.y)) { out.tx = drag.x / scale * 1.25 || 1e-6; out.ty = drag.y / scale * 1.25; drag.x = drag.y = 0; }
      return out;
    }

    flush() { this.pressed.clear(); this.drag.x = this.drag.y = 0; }
  };
})(globalThis.NP);
