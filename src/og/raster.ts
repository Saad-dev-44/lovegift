// A tiny software canvas with only the parts of CanvasRenderingContext2D that
// the pixel-art code uses. It lets the server (Cloudflare Functions, which have
// no <canvas>) draw the exact same characters for the link-preview image.

type RGBA = [number, number, number, number];

const colorCache = new Map<string, RGBA>();

function parseColor(input: string): RGBA {
  const hit = colorCache.get(input);
  if (hit) return hit;
  let out: RGBA = [0, 0, 0, 1];
  const s = input.trim().toLowerCase();
  if (s.startsWith('#')) {
    let h = s.slice(1);
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16);
    out = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  } else {
    const m = s.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(',').map((v) => parseFloat(v));
      out = [p[0] | 0, p[1] | 0, p[2] | 0, p.length > 3 ? p[3] : 1];
    }
  }
  colorCache.set(input, out);
  return out;
}

export class RasterCanvas {
  readonly data: Uint8ClampedArray;
  private readonly ctx: RasterContext;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8ClampedArray(width * height * 4);
    this.ctx = new RasterContext(this);
  }

  getContext(): RasterContext {
    return this.ctx;
  }
}

interface ImageLike {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export class RasterContext {
  fillStyle = '#000000';
  globalAlpha = 1;
  imageSmoothingEnabled = false;
  // Only scale + translate are needed: x' = a*x + e, y' = d*y + f.
  private a = 1;
  private d = 1;
  private e = 0;
  private f = 0;

  constructor(readonly canvas: RasterCanvas) {}

  translate(x: number, y: number): void {
    this.e += this.a * x;
    this.f += this.d * y;
  }

  scale(x: number, y: number): void {
    this.a *= x;
    this.d *= y;
  }

  setTransform(a = 1, _b = 0, _c = 0, d = 1, e = 0, f = 0): void {
    this.a = a;
    this.d = d;
    this.e = e;
    this.f = f;
  }

  save(): void {}
  restore(): void {}

  private box(x: number, y: number, w: number, h: number): [number, number, number, number] {
    const x0 = this.a * x + this.e;
    const x1 = this.a * (x + w) + this.e;
    const y0 = this.d * y + this.f;
    const y1 = this.d * (y + h) + this.f;
    return [
      Math.max(0, Math.round(Math.min(x0, x1))),
      Math.max(0, Math.round(Math.min(y0, y1))),
      Math.min(this.canvas.width, Math.round(Math.max(x0, x1))),
      Math.min(this.canvas.height, Math.round(Math.max(y0, y1))),
    ];
  }

  private blend(i: number, r: number, g: number, b: number, a: number): void {
    const d = this.canvas.data;
    if (a >= 1) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = 255;
      return;
    }
    if (a <= 0) return;
    const da = d[i + 3] / 255;
    const oa = a + da * (1 - a);
    d[i] = (r * a + d[i] * da * (1 - a)) / oa;
    d[i + 1] = (g * a + d[i + 1] * da * (1 - a)) / oa;
    d[i + 2] = (b * a + d[i + 2] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    const [r, g, b, a0] = parseColor(this.fillStyle);
    const a = a0 * this.globalAlpha;
    const [x0, y0, x1, y1] = this.box(x, y, w, h);
    const W = this.canvas.width;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.blend((j * W + i) * 4, r, g, b, a);
  }

  clearRect(x: number, y: number, w: number, h: number): void {
    const [x0, y0, x1, y1] = this.box(x, y, w, h);
    const W = this.canvas.width;
    const d = this.canvas.data;
    for (let j = y0; j < y1; j++) d.fill(0, (j * W + x0) * 4, (j * W + x1) * 4);
  }

  getImageData(x: number, y: number, w: number, h: number): ImageLike {
    const out = new Uint8ClampedArray(w * h * 4);
    const W = this.canvas.width;
    const H = this.canvas.height;
    const d = this.canvas.data;
    for (let j = 0; j < h; j++) {
      const sy = y + j;
      if (sy < 0 || sy >= H) continue;
      for (let i = 0; i < w; i++) {
        const sx = x + i;
        if (sx < 0 || sx >= W) continue;
        const s = (sy * W + sx) * 4;
        const t = (j * w + i) * 4;
        out[t] = d[s];
        out[t + 1] = d[s + 1];
        out[t + 2] = d[s + 2];
        out[t + 3] = d[s + 3];
      }
    }
    return { width: w, height: h, data: out };
  }

  putImageData(img: ImageLike, x: number, y: number): void {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const d = this.canvas.data;
    for (let j = 0; j < img.height; j++) {
      const ty = y + j;
      if (ty < 0 || ty >= H) continue;
      for (let i = 0; i < img.width; i++) {
        const tx = x + i;
        if (tx < 0 || tx >= W) continue;
        const s = (j * img.width + i) * 4;
        const t = (ty * W + tx) * 4;
        d[t] = img.data[s];
        d[t + 1] = img.data[s + 1];
        d[t + 2] = img.data[s + 2];
        d[t + 3] = img.data[s + 3];
      }
    }
  }

  /** drawImage(src, dx, dy) | (src, dx, dy, dw, dh) | (src, sx, sy, sw, sh, dx, dy, dw, dh), nearest neighbour. */
  drawImage(src: RasterCanvas, ...n: number[]): void {
    let sx = 0;
    let sy = 0;
    let sw = src.width;
    let sh = src.height;
    let dx: number;
    let dy: number;
    let dw = src.width;
    let dh = src.height;
    if (n.length === 2) [dx, dy] = n;
    else if (n.length === 4) [dx, dy, dw, dh] = n;
    else [sx, sy, sw, sh, dx, dy, dw, dh] = n;
    const [x0, y0, x1, y1] = this.box(dx, dy, dw, dh);
    const W = this.canvas.width;
    const s = src.data;
    for (let j = y0; j < y1; j++) {
      const uy = ((j + 0.5 - this.f) / this.d - dy) / dh;
      const py = Math.floor(sy + uy * sh);
      if (py < 0 || py >= src.height) continue;
      for (let i = x0; i < x1; i++) {
        const ux = ((i + 0.5 - this.e) / this.a - dx) / dw;
        const px = Math.floor(sx + ux * sw);
        if (px < 0 || px >= src.width) continue;
        const k = (py * src.width + px) * 4;
        const a = (s[k + 3] / 255) * this.globalAlpha;
        if (a > 0) this.blend((j * W + i) * 4, s[k], s[k + 1], s[k + 2], a);
      }
    }
  }
}

export function rasterFactory(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = new RasterCanvas(w, h);
  return [c as unknown as HTMLCanvasElement, c.getContext() as unknown as CanvasRenderingContext2D];
}
