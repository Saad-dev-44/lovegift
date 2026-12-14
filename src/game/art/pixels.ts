// Tiny helpers for drawing pixel art into canvases. Every sprite in the game is
// drawn by code at boot: there are no image files.

export type RGB = [number, number, number];

type CanvasFactory = (w: number, h: number) => [HTMLCanvasElement, CanvasRenderingContext2D];
let factory: CanvasFactory | null = null;

/** Lets the server draw the same art into a software canvas (see src/og/raster.ts). */
export function setCanvasFactory(f: CanvasFactory | null): void {
  factory = f;
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (factory) return factory(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  return `#${((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1)}`;
}

export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export const darken = (c: string, t: number) => mix(c, '#1c0f24', t);
export const lighten = (c: string, t: number) => mix(c, '#ffffff', t);

export function hexToInt(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/** Small deterministic random generator so decorations look the same every play. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A pen that draws into a canvas region with an offset. */
export class Pen {
  constructor(
    public ctx: CanvasRenderingContext2D,
    public ox = 0,
    public oy = 0,
  ) {}

  px(x: number, y: number, c: string): void {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + x, this.oy + y, 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, c: string): void {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + x, this.oy + y, w, h);
  }

  /** Inclusive horizontal line from x1 to x2. */
  h(x1: number, x2: number, y: number, c: string): void {
    this.rect(Math.min(x1, x2), y, Math.abs(x2 - x1) + 1, 1, c);
  }

  /** Inclusive vertical line from y1 to y2. */
  v(x: number, y1: number, y2: number, c: string): void {
    this.rect(x, Math.min(y1, y2), 1, Math.abs(y2 - y1) + 1, c);
  }

  /** Rows of [x1, x2] spans starting at row y. */
  spans(y: number, rows: Array<[number, number] | null>, c: string): void {
    rows.forEach((r, i) => {
      if (r) this.h(r[0], r[1], y + i, c);
    });
  }

  /** Draws ASCII art: each character is looked up in `map` ('.' or ' ' = transparent). */
  ascii(x: number, y: number, rows: string[], map: Record<string, string>): void {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = map[row[i]];
        if (c) this.px(x + i, y + j, c);
      }
    });
  }

  disc(cx: number, cy: number, r: number, c: string): void {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) this.px(x, y, c);
      }
    }
  }
}

/** True when pixel (i, j) of a w x h box lies inside a heart shape. */
export function inHeart(i: number, j: number, w: number, h: number): boolean {
  const x = (((i + 0.5) / w) * 2 - 1) * 1.16;
  const y = (1 - (j + 0.5) / h) * 2.3 - 1.05;
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

export function heartShape(pen: Pen, x0: number, y0: number, w: number, h: number, fill: (i: number, j: number) => string | null): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (inHeart(i, j, w, h)) {
        const c = fill(i, j);
        if (c) pen.px(x0 + i, y0 + j, c);
      }
    }
  }
}

/**
 * Adds a 1px outline around every opaque shape inside a region: each
 * transparent pixel touching an opaque one (4-neighbours) gets `color`.
 */
export function outline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  const img = ctx.getImageData(x, y, w, h);
  const d = img.data;
  const [r, g, b] = hexToRgb(color);
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (solid[k]) continue;
      const near =
        (i > 0 && solid[k - 1]) || (i < w - 1 && solid[k + 1]) || (j > 0 && solid[k - w]) || (j < h - 1 && solid[k + w]);
      if (near) {
        d[k * 4] = r;
        d[k * 4 + 1] = g;
        d[k * 4 + 2] = b;
        d[k * 4 + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, x, y);
}

/**
 * Vertical gradient in stepped bands with a checkerboard dither between them,
 * the classic 16-bit sky look.
 */
export function ditherGradient(pen: Pen, x: number, y: number, w: number, h: number, stops: string[]): void {
  const n = stops.length;
  if (n === 1) {
    pen.rect(x, y, w, h, stops[0]);
    return;
  }
  const bands = (n - 1) * 4;
  const colors: string[] = [];
  for (let b = 0; b <= bands; b++) {
    const t = b / bands;
    const seg = Math.min(n - 2, Math.floor(t * (n - 1)));
    colors.push(mix(stops[seg], stops[seg + 1], t * (n - 1) - seg));
  }
  const bandH = h / (bands + 1);
  for (let j = 0; j < h; j++) {
    const fb = j / bandH;
    const b = Math.min(bands, Math.floor(fb));
    const next = Math.min(bands, b + 1);
    const frac = fb - b;
    if (frac > 0.75 && next !== b) {
      // Dither row into the next band.
      for (let i = 0; i < w; i++) pen.px(x + i, y + j, (i + j) % 2 === 0 ? colors[next] : colors[b]);
    } else {
      pen.rect(x, y + j, w, 1, colors[b]);
    }
  }
}
