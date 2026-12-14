// The link-preview picture: a "LOYALTY TEST" banner over the couple in their
// theme's world. One 150 x 79 picture, painted with the game's own pixel-art
// code, on the server (see card.ts).

import { drawPortrait, OUTLINE } from '../game/art/characters';
import { makeCanvas } from '../game/art/pixels';
import { cloudPuffy, farLayer, groundCanvas, GROUND_HEADROOM, heartSmall, LAYER_W, nearLayer, sky, sun, type Art } from '../game/art/world';
import type { GameConfig } from '../shared/config';
import { getTheme, type Theme } from '../shared/themes';
import { titleBitmap } from './title';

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

  const small = heartSmall(theme);
  for (const [x, y] of [
    [69, 42],
    [14, 34],
    [125, 36],
  ])
    at(small, x, y);

  const title = banner(titleBitmap(config.lang), theme);
  at(title, (SCENE_W - title.width + 2) / 2, 3);
}

/** A tilted-tape style banner (drawn straight: pixel art does not rotate) with white lettering. */
function banner(rows: string[], theme: Theme): Art {
  const padX = 6;
  const padY = 4;
  const w = rows[0].length + padX * 2;
  const h = rows.length + padY * 2;
  const [c, ctx] = makeCanvas(w + 2, h + 2);
  const { heart, heartLight, heartDark } = theme.colors;
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(2, 2, w, h);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = heart;
  ctx.fillRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = heartLight;
  ctx.fillRect(1, 1, w - 2, 1);
  ctx.fillStyle = heartDark;
  ctx.fillRect(1, h - 2, w - 2, 1);
  for (const [color, dy] of [
    [heartDark, 1],
    ['#ffffff', 0],
  ] as const) {
    ctx.fillStyle = color;
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '#') ctx.fillRect(padX + x, padY + y + dy, 1, 1);
    });
  }
  return c;
}
