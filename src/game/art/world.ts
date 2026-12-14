// Procedural world art: hearts, ground, parallax layers, decorations, clouds
// and particles. Colours come from the theme so new themes re-skin everything.

import type { Theme, SceneLook } from '../../shared/themes';
import { OUTLINE } from './characters';
import { darken, ditherGradient, heartShape, lighten, makeCanvas, mix, outline, Pen, rng } from './pixels';

export type Art = HTMLCanvasElement;

// ---------------------------------------------------------------------------
// Hearts & particles

const SMALL_HEART = [
  '.LH...HH.',
  'LWHH.HHHH',
  'LHHHHHHHH',
  'HHHHHHHHS',
  '.HHHHHHS.',
  '..HHHHS..',
  '...HHS...',
  '....S....',
];

export function heartSmall(theme: Theme): Art {
  const [c, ctx] = makeCanvas(11, 10);
  const { heart, heartLight, heartDark } = theme.colors;
  new Pen(ctx, 1, 1).ascii(0, 0, SMALL_HEART, { H: heart, L: heartLight, S: heartDark, W: '#ffffff' });
  outline(ctx, 0, 0, 11, 10, OUTLINE);
  return c;
}

/** The bigger "memory" heart: gold rim, then a dark outline. */
export function heartBig(theme: Theme): Art {
  const w = 13;
  const h = 12;
  const [c, ctx] = makeCanvas(w + 4, h + 4);
  const { heart, heartLight, heartDark, gold } = theme.colors;
  heartShape(new Pen(ctx, 2, 2), 0, 0, w, h, (i, j) => {
    if (i <= 2 && j <= 3 && !(i === 0 && j === 0)) return heartLight;
    if (i + j > w + 2) return heartDark;
    return heart;
  });
  const p = new Pen(ctx, 2, 2);
  p.px(2, 2, '#ffffff');
  p.px(3, 2, '#ffffff');
  p.px(2, 3, '#ffffff');
  outline(ctx, 0, 0, w + 4, h + 4, gold);
  outline(ctx, 0, 0, w + 4, h + 4, OUTLINE);
  return c;
}

export function heartHuge(theme: Theme, w = 26, h = 23): Art {
  const [c, ctx] = makeCanvas(w + 2, h + 2);
  const { heart, heartLight, heartDark } = theme.colors;
  heartShape(new Pen(ctx, 1, 1), 0, 0, w, h, (i, j) => {
    if ((i - 6) * (i - 6) + (j - 5) * (j - 5) < 6) return '#ffffff';
    if (i < w * 0.45 && j < h * 0.4) return heartLight;
    if (i + j > w * 1.05) return heartDark;
    return heart;
  });
  outline(ctx, 0, 0, w + 2, h + 2, OUTLINE);
  return c;
}

export function particleHeart(): Art {
  const [c, ctx] = makeCanvas(7, 6);
  new Pen(ctx).ascii(0, 0, ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], { X: '#ffffff' });
  return c;
}

export function particleSquare(size = 2): Art {
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function particleSpark(): Art {
  const [c, ctx] = makeCanvas(5, 5);
  new Pen(ctx).ascii(0, 0, ['..X..', '..X..', 'XXXXX', '..X..', '..X..'], { X: '#ffffff' });
  return c;
}

export function particleDust(): Art {
  const [c, ctx] = makeCanvas(4, 4);
  new Pen(ctx).ascii(0, 0, ['.XX.', 'XXXX', 'XXXX', '.XX.'], { X: '#ffffff' });
  return c;
}

/** Soft round glow made of stepped alpha rings (stays pixel-art friendly). */
export function glow(size = 32, color = '#ffffff'): Art {
  const [c, ctx] = makeCanvas(size, size);
  const r = size / 2;
  const steps = [0.08, 0.14, 0.22, 0.32];
  ctx.fillStyle = color;
  steps.forEach((a, k) => {
    ctx.globalAlpha = a;
    const rr = r * (1 - k / steps.length);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - r;
        const dy = y + 0.5 - r;
        if (dx * dx + dy * dy <= rr * rr) ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  ctx.globalAlpha = 1;
  return c;
}

export function bubble(theme: Theme): Art {
  const [c, ctx] = makeCanvas(15, 14);
  const p = new Pen(ctx, 1, 1);
  p.ascii(0, 0, ['.WWWWWWWWWWW.', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', 'WWWWWWWWWWWWW', '.WWWWWWWWWWW.', '....WWW......', '....WW.......', '....W........'], {
    W: '#ffffff',
  });
  p.ascii(3, 1, ['.HH.HH.', 'HHHHHHH', 'HHHHHHH', '.HHHHH.', '..HHH..', '...H...'], { H: theme.colors.heart });
  outline(ctx, 0, 0, 15, 14, OUTLINE);
  return c;
}

// ---------------------------------------------------------------------------
// Sky, sun, moon, stars, clouds

export function sky(look: SceneLook, w: number, h: number): Art {
  const [c, ctx] = makeCanvas(w, h);
  ditherGradient(new Pen(ctx), 0, 0, w, h, look.sky);
  return c;
}

export function sun(look: SceneLook): Art {
  const s = 40;
  const [c, ctx] = makeCanvas(s, s);
  const p = new Pen(ctx);
  const col = look.sun?.color ?? '#fff3c4';
  const g = look.sun?.glow ?? '#ffd6a0';
  ctx.globalAlpha = 0.35;
  p.disc(20, 20, 19.5, g);
  ctx.globalAlpha = 0.6;
  p.disc(20, 20, 16, g);
  ctx.globalAlpha = 1;
  p.disc(20, 20, 12.5, col);
  // horizontal stripes cut into the bottom: retro sunset style
  for (const [y, hh] of [
    [24, 1],
    [27, 2],
    [30, 2],
  ]) {
    ctx.clearRect(7, y, 26, hh);
    ctx.globalAlpha = 0.6;
    p.rect(7, y, 26, hh, g);
    ctx.globalAlpha = 1;
  }
  return c;
}

export function moon(): Art {
  const [c, ctx] = makeCanvas(44, 44);
  const p = new Pen(ctx);
  ctx.globalAlpha = 0.12;
  p.disc(22, 22, 21.5, '#fff6d8');
  ctx.globalAlpha = 0.22;
  p.disc(22, 22, 17, '#fff6d8');
  ctx.globalAlpha = 1;
  p.disc(22, 22, 11.5, '#fff6d8');
  p.disc(19, 19, 2.2, '#f0dfb4');
  p.disc(26, 24, 3, '#f0dfb4');
  p.disc(20, 27, 1.5, '#f0dfb4');
  p.px(16, 15, '#ffffff');
  p.px(17, 15, '#ffffff');
  return c;
}

export function star(big: boolean): Art {
  if (!big) return particleSquare(1);
  const [c, ctx] = makeCanvas(3, 3);
  new Pen(ctx).ascii(0, 0, ['.X.', 'XWX', '.X.'], { X: '#ffeebb', W: '#ffffff' });
  return c;
}

export function cloudPuffy(look: SceneLook): Art {
  const [c, ctx] = makeCanvas(36, 16);
  const p = new Pen(ctx, 1, 1);
  const { color, shade } = look.clouds;
  for (const [x, y, r] of [
    [8, 9, 5],
    [15, 6, 6.5],
    [23, 7, 5.5],
    [28, 10, 4],
    [5, 11, 3.5],
  ] as Array<[number, number, number]>)
    p.disc(x, y, r, color);
  p.rect(4, 11, 26, 3, color);
  p.h(5, 29, 13, shade);
  p.h(8, 26, 12, shade);
  return c;
}

export function cloudHeart(look: SceneLook): Art {
  const [c, ctx] = makeCanvas(24, 21);
  const { color, shade } = look.clouds;
  heartShape(new Pen(ctx, 1, 1), 0, 0, 22, 19, (_i, j) => (j > 13 ? shade : color));
  return c;
}

// ---------------------------------------------------------------------------
// Parallax layers (all tile horizontally: width 256)

export const LAYER_W = 256;

export function farLayer(look: SceneLook, seed: number): Art {
  const h = 120;
  const [c, ctx] = makeCanvas(LAYER_W, h);
  const p = new Pen(ctx);
  const R = rng(seed);
  const { color, light } = look.far;
  const TAU = Math.PI * 2;

  if (look.far.kind === 'city') {
    let x = 0;
    while (x < LAYER_W) {
      let bw = 14 + Math.floor(R() * 16);
      if (LAYER_W - x < 30) bw = LAYER_W - x;
      const bh = 34 + Math.floor(R() * 64);
      const top = h - bh;
      p.rect(x, top, bw - 1, bh, color);
      p.v(x, top, h - 1, light);
      const roof = R();
      if (roof < 0.25) p.rect(x + Math.floor(bw / 2) - 1, top - 6, 1, 6, color);
      else if (roof < 0.45) for (let k = 0; k < 4; k++) p.h(x + k, x + bw - 2 - k, top - 1 - k, color);
      else if (roof < 0.55) heartShape(p, x + Math.floor(bw / 2) - 4, top - 8, 8, 7, () => look.far.windows ?? '#ffd98a');
      for (let wy = top + 4; wy < h - 6; wy += 5) {
        for (let wx = x + 3; wx < x + bw - 4; wx += 4) {
          if (R() < 0.42) p.rect(wx, wy, 2, 2, look.far.windows ?? '#ffd98a');
        }
      }
      x += bw;
    }
    return c;
  }

  const height = (x: number) => {
    if (look.far.kind === 'mountains') {
      // jagged peaks from overlapping triangle waves
      const tri = (f: number, ph: number) => 1 - Math.abs(((((x / LAYER_W) * f + ph) % 1) + 1) % 1 * 2 - 1);
      return 26 + tri(3, 0.1) * 46 + tri(5, 0.6) * 18;
    }
    return 38 + Math.sin((x / LAYER_W) * TAU * 2 + 0.6) * 14 + Math.sin((x / LAYER_W) * TAU * 3 + 2.1) * 9 + Math.sin((x / LAYER_W) * TAU * 5) * 4;
  };
  for (let x = 0; x < LAYER_W; x++) {
    const top = Math.round(h - height(x));
    p.v(x, top, h - 1, color);
    p.px(x, top, light);
    if (look.far.kind === 'mountains') {
      const prev = Math.round(h - height(x - 1));
      if (top < h - 62) p.v(x, top, top + 2 + ((x * 7) % 3), lighten(light, 0.35));
      if (prev > top) p.px(x, top + 1, light);
    } else if ((x * 13) % 29 === 0) {
      // tiny trees on the hills
      p.rect(x, top - 3, 2, 3, darken(color, 0.15));
    }
  }
  return c;
}

export function nearLayer(look: SceneLook, seed: number): Art {
  const h = 60;
  const [c, ctx] = makeCanvas(LAYER_W, h);
  const p = new Pen(ctx);
  const R = rng(seed);
  const { color, light } = look.near;
  // rows of round bushes that wrap around the edges
  const bumps: Array<[number, number, number]> = [];
  for (let x = 0; x < LAYER_W; x += 10 + Math.floor(R() * 14)) bumps.push([x, h - 18 - R() * 16, 9 + R() * 8]);
  for (const [bx, by, r] of bumps) {
    for (const off of [-LAYER_W, 0, LAYER_W]) p.disc(bx + off, by, r, color);
  }
  p.rect(0, h - 18, LAYER_W, 18, color);
  // highlight the top edge
  const img = ctx.getImageData(0, 0, LAYER_W, h).data;
  for (let x = 0; x < LAYER_W; x++) {
    for (let y = 0; y < h; y++) {
      if (img[(y * LAYER_W + x) * 4 + 3] > 0) {
        p.px(x, y, light);
        if ((x + y) % 2 === 0) p.px(x, y + 1, light);
        break;
      }
    }
  }
  return c;
}

export function pitClouds(look: SceneLook): Art {
  const w = 128;
  const h = 48;
  const [c, ctx] = makeCanvas(w, h);
  const p = new Pen(ctx);
  const { color, shade } = look.pit;
  for (let x = -8; x < w + 8; x += 14) {
    for (const off of [-w, 0, w]) {
      p.disc(x + off, 12 + ((x * 7) % 5), 9, shade);
      p.disc(x + off + 2, 11 + ((x * 7) % 5), 8, color);
    }
  }
  p.rect(0, 16, w, h - 16, color);
  return c;
}

// ---------------------------------------------------------------------------
// Ground

export interface GroundSeg {
  x: number;
  w: number;
  /** Raise above the base ground line, in px. */
  h: number;
}

export const GROUND_HEADROOM = 6;

/**
 * Draws every ground segment of a level into one canvas. Canvas y = 0 is
 * `GROUND_HEADROOM + maxRaise` pixels above the base ground line.
 */
export function groundCanvas(look: SceneLook, segs: GroundSeg[], length: number, depth: number, seed: number): Art {
  const maxRaise = Math.max(0, ...segs.map((s) => s.h));
  const top0 = GROUND_HEADROOM + maxRaise;
  const [c, ctx] = makeCanvas(length, top0 + depth);
  const p = new Pen(ctx);
  const R = rng(seed);
  const g = look.ground;
  for (const s of segs) {
    const sy = top0 - s.h;
    p.rect(s.x, sy, s.w, top0 + depth - sy, g.fill);
    // texture
    for (let k = 0; k < (s.w * (depth + s.h)) / 40; k++) {
      const x = s.x + 1 + Math.floor(R() * (s.w - 2));
      const y = sy + 6 + Math.floor(R() * (depth + s.h - 6));
      const r = R();
      if (r < 0.55) p.px(x, y, g.fillDark);
      else if (r < 0.9) p.h(x, x + 1, y, g.speck);
      else heartShape(p, x, y, 5, 4, () => g.speck);
    }
    // grass
    p.h(s.x, s.x + s.w - 1, sy, g.topLight);
    p.rect(s.x, sy + 1, s.w, 3, g.top);
    for (let x = s.x; x < s.x + s.w; x++) {
      const drop = R() < 0.5 ? 1 : R() < 0.5 ? 2 : 0;
      p.v(x, sy + 4, sy + 3 + drop, g.top);
      p.px(x, sy + 4 + drop, g.topDark);
      if (R() < 0.12) p.px(x, sy - 1, g.top); // little blades of grass
      if (R() < 0.05) p.v(x, sy - 2, sy - 1, g.topLight);
    }
    // darker sides and rounded corners
    p.v(s.x, sy + 1, top0 + depth, g.fillDark);
    p.v(s.x + s.w - 1, sy + 1, top0 + depth, g.fillDark);
    ctx.clearRect(s.x, sy, 1, 1);
    ctx.clearRect(s.x + s.w - 1, sy, 1, 1);
  }
  outline(ctx, 0, 0, length, top0 + depth, OUTLINE);
  return c;
}

export function bridgePlank(theme: Theme): Art {
  const [c, ctx] = makeCanvas(10, 9);
  const p = new Pen(ctx);
  heartShape(p, 0, 0, 10, 9, (i, j) => (i < 3 && j < 3 ? theme.colors.heartLight : j > 6 ? theme.colors.heartDark : theme.colors.heart));
  return c;
}

/** A floating one-way platform `w` px wide (canvas has a 1px outline margin). */
export function platformBar(look: SceneLook, w: number): Art {
  const [c, ctx] = makeCanvas(w + 2, 10);
  const p = new Pen(ctx, 1, 1);
  const g = look.ground;
  p.rect(0, 0, w, 7, g.fill);
  p.h(0, w - 1, 0, g.topLight);
  p.rect(0, 1, w, 2, g.top);
  for (let x = 0; x < w; x++) if ((x * 5) % 7 < 3) p.px(x, 3, g.topDark);
  for (let x = 3; x < w - 2; x += 7) p.px(x, 5, g.fillDark);
  p.h(1, w - 2, 7, g.fillDark);
  ctx.clearRect(1, 7, 1, 1);
  ctx.clearRect(w, 7, 1, 1);
  outline(ctx, 0, 0, w + 2, 10, OUTLINE);
  return c;
}

// ---------------------------------------------------------------------------
// Decorations

export function decorTulip(petal: string): Art {
  const [c, ctx] = makeCanvas(7, 11);
  const p = new Pen(ctx, 1, 1);
  p.ascii(0, 0, ['P.P.P', 'PPPPP', 'PPPPP', '.PPP.', '..G..', 'LG.G.', '.GGL.', '..G..', '..G..'], {
    P: petal,
    G: '#3f9a63',
    L: '#6fcf8a',
  });
  p.px(1, 1, lighten(petal, 0.45));
  outline(ctx, 0, 0, 7, 11, OUTLINE);
  return c;
}

export function decorRose(theme: Theme): Art {
  const [c, ctx] = makeCanvas(18, 11);
  const p = new Pen(ctx, 1, 1);
  for (const [x, y, r] of [
    [4, 6, 4],
    [9, 4.5, 4.5],
    [13, 6, 3.5],
  ] as Array<[number, number, number]>)
    p.disc(x, y, r, '#3f9a63');
  p.rect(1, 6, 15, 3, '#3f9a63');
  for (const [x, y] of [
    [3, 3],
    [9, 2],
    [13, 4],
    [6, 6],
  ]) {
    p.rect(x, y, 2, 2, theme.colors.heart);
    p.px(x, y, theme.colors.heartLight);
  }
  p.h(2, 14, 5, '#57b77a');
  outline(ctx, 0, 0, 18, 11, OUTLINE);
  return c;
}

export function decorBush(look: SceneLook): Art {
  const [c, ctx] = makeCanvas(20, 12);
  const p = new Pen(ctx, 1, 1);
  const base = mix(look.ground.top, '#2f7d55', 0.35);
  for (const [x, y, r] of [
    [5, 6, 4.5],
    [10, 4.5, 5],
    [14, 6.5, 4],
  ] as Array<[number, number, number]>)
    p.disc(x, y, r, base);
  p.rect(1, 7, 17, 3, base);
  p.h(6, 12, 1, lighten(base, 0.3));
  p.h(3, 6, 3, lighten(base, 0.3));
  p.h(2, 16, 9, darken(base, 0.2));
  outline(ctx, 0, 0, 20, 12, OUTLINE);
  return c;
}

export function decorHeartTree(theme: Theme, look: SceneLook): Art {
  const [c, ctx] = makeCanvas(32, 42);
  const p = new Pen(ctx, 1, 1);
  const trunk = '#8a5a44';
  p.rect(13, 20, 4, 20, trunk);
  p.v(13, 20, 39, darken(trunk, 0.2));
  p.h(10, 19, 39, darken(trunk, 0.2));
  p.px(11, 38, trunk);
  p.px(18, 38, trunk);
  const leaf = look.stars ? mix(theme.colors.heart, '#7a3f86', 0.25) : theme.colors.heartLight;
  heartShape(p, 0, 0, 30, 26, (i, j) => {
    if ((i * 7 + j * 13) % 11 === 0) return lighten(leaf, 0.35);
    if (i + j > 34 || (j > 20 && (i + j) % 2 === 0)) return darken(leaf, 0.18);
    return leaf;
  });
  outline(ctx, 0, 0, 32, 42, OUTLINE);
  return c;
}

export function decorFence(): Art {
  const [c, ctx] = makeCanvas(34, 14);
  const p = new Pen(ctx, 1, 1);
  const wood = '#fff1f4';
  const shade = '#f2c6d3';
  for (let x = 0; x < 32; x += 6) {
    p.rect(x, 1, 3, 11, wood);
    p.px(x + 1, 0, wood);
    p.v(x + 2, 2, 11, shade);
  }
  p.rect(0, 4, 32, 2, wood);
  p.rect(0, 8, 32, 2, wood);
  p.h(0, 31, 5, shade);
  p.h(0, 31, 9, shade);
  outline(ctx, 0, 0, 34, 14, OUTLINE);
  return c;
}

export function decorBalloon(color: string): Art {
  const [c, ctx] = makeCanvas(13, 34);
  const p = new Pen(ctx, 1, 1);
  heartShape(p, 0, 0, 11, 10, (i, j) => (i < 3 && j < 3 ? lighten(color, 0.5) : j > 7 ? darken(color, 0.15) : color));
  p.px(5, 10, darken(color, 0.2));
  for (let y = 11; y < 32; y++) p.px(5 + (Math.floor(y / 4) % 2), y, '#ffffff');
  outline(ctx, 0, 0, 13, 34, OUTLINE);
  return c;
}

export function decorLamp(lit: boolean): Art {
  const [c, ctx] = makeCanvas(12, 38);
  const p = new Pen(ctx, 1, 1);
  const metal = '#4b3f63';
  p.rect(4, 8, 2, 27, metal);
  p.rect(2, 34, 6, 2, metal);
  p.h(1, 8, 7, metal);
  p.rect(2, 1, 6, 6, lit ? '#ffe9a8' : '#fff7dc');
  p.px(3, 2, '#ffffff');
  p.h(1, 8, 0, metal);
  p.v(1, 1, 6, metal);
  p.v(8, 1, 6, metal);
  heartShape(p, 3, 3, 4, 3, () => (lit ? '#ff9a6a' : '#ffb3c6'));
  outline(ctx, 0, 0, 12, 38, OUTLINE);
  return c;
}

export function decorBench(): Art {
  const [c, ctx] = makeCanvas(28, 14);
  const p = new Pen(ctx, 1, 1);
  const wood = '#c97a5d';
  const dark = '#9c5a45';
  p.rect(0, 0, 26, 2, wood);
  p.rect(0, 3, 26, 2, wood);
  p.rect(0, 7, 26, 2, wood);
  p.h(0, 25, 8, dark);
  p.rect(2, 5, 2, 7, '#4b3f63');
  p.rect(22, 5, 2, 7, '#4b3f63');
  p.rect(2, 0, 2, 7, dark);
  p.rect(22, 0, 2, 7, dark);
  outline(ctx, 0, 0, 28, 14, OUTLINE);
  return c;
}

/** The goal arch at the end of levels 1 and 2. */
export function gate(theme: Theme): Art {
  const w = 34;
  const h = 50;
  const [c, ctx] = makeCanvas(w, h);
  const p = new Pen(ctx, 1, 1);
  const pillar = '#fff1f4';
  const shade = '#f2c6d3';
  // arch
  const cx = 15.5;
  const cy = 16;
  for (let y = 0; y < 17; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= 15.5 && d >= 11.5) p.px(x, y, d > 14 ? shade : pillar);
    }
  }
  p.rect(0, 16, 5, 32, pillar);
  p.rect(27, 16, 5, 32, pillar);
  p.v(4, 16, 47, shade);
  p.v(31, 16, 47, shade);
  p.h(0, 4, 18, shade);
  p.h(27, 31, 18, shade);
  // flowers climbing the arch
  const R = rng(7);
  for (let k = 0; k < 16; k++) {
    const a = Math.PI * (k / 15);
    const x = Math.round(cx - Math.cos(a) * 13.5);
    const y = Math.round(cy - Math.sin(a) * 13.5);
    p.px(x, y, R() < 0.5 ? theme.colors.heart : theme.colors.heartLight);
  }
  for (let y = 22; y < 46; y += 5) {
    p.px(1 + (y % 3), y, theme.colors.heart);
    p.px(28 + (y % 2), y + 2, theme.colors.heartLight);
  }
  // heart on top
  heartShape(p, 10, 0, 12, 11, (i, j) => (i < 4 && j < 3 ? theme.colors.heartLight : theme.colors.heart));
  p.px(13, 2, '#ffffff');
  outline(ctx, 0, 0, w, h, OUTLINE);
  return c;
}

export function signStart(): Art {
  const [c, ctx] = makeCanvas(20, 22);
  const p = new Pen(ctx, 1, 1);
  const wood = '#d9906f';
  const dark = '#a8624c';
  p.rect(8, 10, 2, 10, dark);
  p.rect(0, 1, 18, 10, wood);
  p.h(0, 17, 10, dark);
  p.ascii(3, 3, ['...X....', '...XX...', 'XXXXXX..', 'XXXXXXX.', 'XXXXXX..', '...XX...', '...X....'], { X: '#fff1f4' });
  outline(ctx, 0, 0, 20, 22, OUTLINE);
  return c;
}
