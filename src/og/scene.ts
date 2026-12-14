// The couple under a big heart in their theme's world: one 150 x 79 picture,
// painted with the game's own pixel-art code. Used for link previews (on the
// server) and for the theme pictures on the landing page (in the browser).

import { drawPortrait } from '../game/art/characters';
import { cloudPuffy, farLayer, groundCanvas, GROUND_HEADROOM, heartBig, heartSmall, LAYER_W, nearLayer, sky, sun } from '../game/art/world';
import type { GameConfig } from '../shared/config';
import { getTheme } from '../shared/themes';

export const SCENE_W = 150;
export const SCENE_H = 79;

export function paintScene(config: GameConfig, draw: (art: HTMLCanvasElement, x: number, y: number) => void): void {
  const theme = getTheme(config.theme);
  const look = theme.title;
  const at = (art: HTMLCanvasElement, x: number, y: number) => draw(art, Math.round(x), Math.round(y));
  const base = 66;

  at(sky(look, SCENE_W, SCENE_H), 0, 0);
  if (look.sun) at(sun(look), 104, 6);
  at(cloudPuffy(look), 6, 8);
  at(cloudPuffy(look), 112, 16);
  const far = farLayer(look, 7);
  const near = nearLayer(look, 8);
  for (let x = -40; x < SCENE_W; x += LAYER_W) at(far, x, base - 120 + 22);
  for (let x = -90; x < SCENE_W; x += LAYER_W) at(near, x, base - 60 + 14);
  at(groundCanvas(look, [{ x: -2, w: SCENE_W + 4, h: 0 }], SCENE_W, 24, 11), 0, base - GROUND_HEADROOM);

  at(drawPortrait(config.from.look, 1, 'idle0', false), 38, base - 31);
  at(drawPortrait(config.to.look, 1, 'cheer', true), 80, base - 31);

  at(heartBig(theme), (SCENE_W - 17) / 2, 16);
  const small = heartSmall(theme);
  for (const [x, y] of [
    [54, 11],
    [88, 8],
    [24, 24],
    [112, 26],
  ])
    at(small, x, y);
}
