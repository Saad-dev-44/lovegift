// Boots one PixelCrush game inside a #stage element that contains #game (the
// Phaser canvas parent) and #ui (the HTML overlay).

import Phaser from 'phaser';
import type { GameConfig } from '../shared/config';
import { GRAVITY, VIEW_W, viewHeightFor } from './constants';
import { GameContext, type GameOptions } from './context';
import { BootScene } from './scenes/BootScene';
import { EndingScene } from './scenes/EndingScene';
import { LevelScene } from './scenes/LevelScene';
import { TitleScene } from './scenes/TitleScene';
import { Overlay } from './ui/overlay';

export type { GameOptions } from './context';

export interface GameHandle {
  game: Phaser.Game;
  ctx: GameContext;
  destroy(): void;
}

export function startGame(stage: HTMLElement, config: GameConfig, opts: GameOptions = {}): GameHandle {
  const gameEl = stage.querySelector<HTMLElement>('#game')!;
  const uiEl = stage.querySelector<HTMLElement>('#ui')!;
  const ctx = new GameContext(config, opts);
  ctx.ui = new Overlay(uiEl, ctx);

  const measure = () => {
    const r = stage.getBoundingClientRect();
    // 1% of the stage width, used by the overlay CSS for crisp, proportional text.
    stage.style.setProperty('--u', `${(r.width / 100).toFixed(3)}px`);
    return viewHeightFor(r.width, r.height);
  };

  const game = new Phaser.Game({
    type: opts.renderer === 'canvas' ? Phaser.CANVAS : Phaser.AUTO,
    parent: gameEl,
    width: VIEW_W,
    height: measure(),
    backgroundColor: ctx.theme.title.sky[0],
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, debug: false } },
    audio: { noAudio: true },
    banner: false,
    disableContextMenu: true,
    input: { activePointers: 3 },
    render: { powerPreference: 'low-power' },
    scene: [BootScene, TitleScene, LevelScene, EndingScene],
    callbacks: {
      preBoot: (g) => {
        g.registry.set('ctx', ctx);
      },
    },
  });
  ctx.game = game;

  let pending = 0;
  const onResize = () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(() => {
      const h = measure();
      if (game.scale && h !== game.scale.height) game.scale.setGameSize(VIEW_W, h);
      else game.scale?.refresh();
    }, 90);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(stage);
  window.addEventListener('orientationchange', onResize);

  return {
    game,
    ctx,
    destroy() {
      ro.disconnect();
      window.removeEventListener('orientationchange', onResize);
      ctx.audio.stop();
      game.destroy(true);
    },
  };
}
