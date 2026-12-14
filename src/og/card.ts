// The link-preview picture (Open Graph image) for a game: the couple, drawn with
// the same pixel-art code as the game, facing each other under a big heart.
// 150 x 79 art pixels, scaled 8x to 1200 x 632.

import { setCanvasFactory } from '../game/art/pixels';
import type { GameConfig } from '../shared/config';
import { getTheme } from '../shared/themes';
import { encodePNG } from './png';
import { RasterCanvas, rasterFactory, type RasterContext } from './raster';
import { paintScene, SCENE_H, SCENE_W } from './scene';

export const OG_SCALE = 8;

export function renderOgImage(config: GameConfig): Uint8Array {
  setCanvasFactory(rasterFactory);
  try {
    const canvas = new RasterCanvas(SCENE_W, SCENE_H);
    const ctx = canvas.getContext();
    paintScene(config, (art, x, y) => ctx.drawImage(art as unknown as RasterCanvas, x, y));
    return encodePNG(SCENE_W, SCENE_H, flatten(ctx, getTheme(config.theme).colors.bg1), OG_SCALE);
  } finally {
    setCanvasFactory(null);
  }
}

/** Puts the image on an opaque background (PNG output ignores alpha). */
function flatten(ctx: RasterContext, bg: string): Uint8ClampedArray {
  const d = ctx.canvas.data;
  const n = parseInt(bg.replace('#', ''), 16);
  const br = n >> 16;
  const bgc = (n >> 8) & 255;
  const bb = n & 255;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    d[i] = d[i] * a + br * (1 - a);
    d[i + 1] = d[i + 1] * a + bgc * (1 - a);
    d[i + 2] = d[i + 2] * a + bb * (1 - a);
    d[i + 3] = 255;
  }
  return d;
}
