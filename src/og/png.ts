// A small PNG encoder for pixel art, in plain JavaScript so it runs the same in
// Cloudflare Functions and in Node. Each art pixel becomes a `scale` x `scale`
// block. Rows that repeat use the PNG "Up" filter (all zeros) and the deflate
// stream only uses run-length matches, which keeps it fast and the files small.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; ) {
    const end = Math.min(bytes.length, i + 5552);
    for (; i < end; i++) {
      a += bytes[i];
      b += a;
    }
    a %= 65521;
    b %= 65521;
  }
  return ((b << 16) | a) >>> 0;
}

class BitWriter {
  buf = new Uint8Array(1 << 16);
  len = 0;
  private acc = 0;
  private n = 0;

  private ensure(extra: number): void {
    if (this.len + extra <= this.buf.length) return;
    const next = new Uint8Array(Math.max(this.buf.length * 2, this.len + extra));
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  /** Writes `count` bits of `value`, least significant bit first. */
  bits(value: number, count: number): void {
    this.acc |= value << this.n;
    this.n += count;
    while (this.n >= 8) {
      this.ensure(1);
      this.buf[this.len++] = this.acc & 255;
      this.acc >>>= 8;
      this.n -= 8;
    }
  }

  /** Writes a Huffman code (most significant bit first). */
  code(code: number, count: number): void {
    let rev = 0;
    for (let i = 0; i < count; i++) rev |= ((code >> i) & 1) << (count - 1 - i);
    this.bits(rev, count);
  }

  flush(): Uint8Array {
    if (this.n > 0) {
      this.ensure(1);
      this.buf[this.len++] = this.acc & 255;
      this.acc = 0;
      this.n = 0;
    }
    return this.buf.subarray(0, this.len);
  }
}

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];

function literal(w: BitWriter, v: number): void {
  if (v < 144) w.code(0x30 + v, 8);
  else if (v < 256) w.code(0x190 + v - 144, 9);
  else if (v < 280) w.code(v - 256, 7);
  else w.code(0xc0 + v - 280, 8);
}

function runLength(w: BitWriter, len: number): void {
  let k = LEN_BASE.length - 1;
  while (LEN_BASE[k] > len) k--;
  literal(w, 257 + k);
  if (LEN_EXTRA[k]) w.bits(len - LEN_BASE[k], LEN_EXTRA[k]);
  w.code(0, 5); // distance code 0 = distance 1
}

/** zlib stream (fixed Huffman, run-length matches only). */
function zlib(data: Uint8Array): Uint8Array {
  const w = new BitWriter();
  w.bits(0x78, 8);
  w.bits(0x01, 8);
  w.bits(1, 1); // final block
  w.bits(1, 2); // fixed Huffman
  let i = 0;
  const n = data.length;
  while (i < n) {
    if (i > 0) {
      const prev = data[i - 1];
      let run = 0;
      while (run < 258 && i + run < n && data[i + run] === prev) run++;
      if (run >= 3) {
        runLength(w, run);
        i += run;
        continue;
      }
    }
    literal(w, data[i]);
    i++;
  }
  literal(w, 256);
  const body = w.flush();
  const out = new Uint8Array(body.length + 4);
  out.set(body);
  const a = adler32(data);
  out[body.length] = a >>> 24;
  out[body.length + 1] = (a >>> 16) & 255;
  out[body.length + 2] = (a >>> 8) & 255;
  out[body.length + 3] = a & 255;
  return out;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}

/**
 * Encodes an RGBA buffer (alpha is ignored: draw an opaque background first)
 * as a PNG scaled up by an integer factor.
 */
export function encodePNG(width: number, height: number, rgba: Uint8ClampedArray, scale = 1): Uint8Array {
  const W = width * scale;
  const H = height * scale;
  // Palette when there are 256 colours or fewer (almost always for pixel art).
  const index = new Map<number, number>();
  const pix = new Uint32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const c = (rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2];
    pix[i] = c;
    if (index.size <= 256 && !index.has(c)) index.set(c, index.size);
  }
  const indexed = index.size <= 256;
  const bpp = indexed ? 1 : 3;
  const rowLen = 1 + W * bpp;
  const raw = new Uint8Array(rowLen * H);
  for (let y = 0; y < height; y++) {
    const base = y * scale * rowLen;
    raw[base] = 0; // filter: none
    let o = base + 1;
    for (let x = 0; x < width; x++) {
      const c = pix[y * width + x];
      for (let k = 0; k < scale; k++) {
        if (indexed) raw[o++] = index.get(c)!;
        else {
          raw[o++] = c >> 16;
          raw[o++] = (c >> 8) & 255;
          raw[o++] = c & 255;
        }
      }
    }
    // The repeated rows use filter "Up" with all-zero data (already zeroed).
    for (let k = 1; k < scale; k++) raw[base + k * rowLen] = 2;
  }

  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, W);
  v.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = indexed ? 3 : 2; // colour type: palette or RGB
  const parts: Uint8Array[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr)];
  if (indexed) {
    const plte = new Uint8Array(index.size * 3);
    for (const [c, i] of index) {
      plte[i * 3] = c >> 16;
      plte[i * 3 + 1] = (c >> 8) & 255;
      plte[i * 3 + 2] = c & 255;
    }
    parts.push(chunk('PLTE', plte));
  }
  parts.push(chunk('IDAT', zlib(raw)), chunk('IEND', new Uint8Array(0)));
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
