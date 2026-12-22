// PROTOTYPE - NOT FOR PRODUCTION
// Ordem de carga. É a única lista: a página e os testes leem daqui.
(function (NP) {
  'use strict';
  NP.manifest = {
    /** Regras do jogo: rodam também no Node, sem navegador. */
    sim: [
      'sim/pool', 'sim/scripts', 'sim/bullets', 'sim/lasers', 'sim/items', 'sim/player', 'sim/foes',
      'stages/stagehand', 'stages/stage1', 'stages/stage2', 'stages/stage3', 'stages/stage4', 'stages/stage5',
      'sim/world', 'sim/pilot',
    ],
    /** Tela, som e interface. */
    page: [
      'core/gl', 'core/input', 'gfx/glsl', 'gfx/scenes', 'gfx/figures', 'gfx/masks', 'gfx/sprites', 'gfx/post',
      'gfx/ribbons', 'gfx/particles', 'gfx/renderer', 'audio/dsp', 'audio/themes', 'audio/audio', 'ui/hud', 'ui/menu', 'main',
    ],
  };
  if (typeof document === 'undefined') return;
  for (const f of [...NP.manifest.sim, ...NP.manifest.page]) document.write(`<script src="js/${f}.js"><\/script>`);
})(globalThis.NP);
