// Particle effects on a canvas above the game: confetti, heart bursts, sparks
// and fireworks. Runs only while particles are alive.

import type { GameContext } from './context';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'rect' | 'heart' | 'spark';
  spin: number;
  rot: number;
}

const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

export class Fx {
  private canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private ps: P[] = [];
  private raf = 0;
  private last = 0;
  private scale = 1;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    private host: HTMLElement,
    private ctx: GameContext,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fx-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    this.g = this.canvas.getContext('2d')!;
    this.resize();
    ctx.on(window, 'resize', () => this.resize());
    ctx.abort.signal.addEventListener('abort', () => cancelAnimationFrame(this.raf));
  }

  resize(): void {
    const r = this.host.getBoundingClientRect();
    // Draw in chunky "art pixels": 1 art pixel = 1% of the stage width / 2.
    this.scale = Math.max(2, Math.round(r.width / 200));
    this.canvas.width = Math.max(1, Math.round(r.width / this.scale));
    this.canvas.height = Math.max(1, Math.round(r.height / this.scale));
  }

  /** Position (in art pixels) of the centre of an element. */
  at(node: Element | null): { x: number; y: number } {
    const hr = this.host.getBoundingClientRect();
    if (!node) return { x: this.canvas.width / 2, y: this.canvas.height / 2 };
    const r = node.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - hr.left) / this.scale, y: (r.top + r.height / 2 - hr.top) / this.scale };
  }

  private add(p: Partial<P> & { x: number; y: number }): void {
    this.ps.push({ vx: 0, vy: 0, g: 0, life: 0, max: 1, size: 2, color: '#fff', kind: 'rect', spin: 0, rot: 0, ...p });
  }

  confetti(n = 60, from?: { x: number; y: number }): void {
    if (this.reduced) n = Math.min(n, 12);
    const colors = this.ctx.theme.colors.confetti;
    const w = this.canvas.width;
    for (let i = 0; i < n; i++) {
      const x = from ? from.x : Math.random() * w;
      const y = from ? from.y : -4;
      const a = from ? -Math.PI / 2 + (Math.random() - 0.5) * 2.2 : Math.PI / 2;
      const sp = from ? 40 + Math.random() * 90 : 10 + Math.random() * 30;
      this.add({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: 70,
        max: 1.6 + Math.random() * 1.6,
        size: 1 + Math.round(Math.random() * 2),
        color: colors[i % colors.length],
        spin: (Math.random() - 0.5) * 12,
      });
    }
    this.run();
  }

  hearts(n = 14, from?: { x: number; y: number }): void {
    if (this.reduced) n = Math.min(n, 6);
    const c = this.ctx.theme.colors;
    const o = from ?? { x: this.canvas.width / 2, y: this.canvas.height / 2 };
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 20 + Math.random() * 50;
      this.add({
        x: o.x,
        y: o.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 25,
        g: 40,
        max: 0.9 + Math.random() * 0.7,
        color: [c.heart, c.heartLight, '#ffffff'][i % 3],
        kind: 'heart',
      });
    }
    this.run();
  }

  sparks(n = 16, from?: { x: number; y: number }, color?: string): void {
    const o = from ?? { x: this.canvas.width / 2, y: this.canvas.height / 2 };
    const gold = color ?? this.ctx.theme.colors.gold;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 70;
      this.add({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 30, max: 0.5 + Math.random() * 0.5, color: i % 2 ? gold : '#ffffff', kind: 'spark' });
    }
    this.run();
  }

  firework(): void {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const x = w * (0.15 + Math.random() * 0.7);
    const y = h * (0.1 + Math.random() * 0.3);
    const color = this.ctx.theme.colors.confetti[Math.floor(Math.random() * this.ctx.theme.colors.confetti.length)];
    const n = this.reduced ? 10 : 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sp = 35 + Math.random() * 25;
      this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 22, max: 1 + Math.random() * 0.5, color, kind: Math.random() < 0.2 ? 'heart' : 'spark' });
    }
    this.ctx.sfx('firework');
    this.run();
  }

  private run(): void {
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.raf = this.ps.length && this.ctx.alive ? requestAnimationFrame(tick) : 0;
      if (!this.raf) this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private step(dt: number): void {
    const g = this.g;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const next: P[] = [];
    for (const p of this.ps) {
      p.life += dt;
      if (p.life >= p.max) continue;
      p.vy += p.g * dt;
      p.vx *= 1 - 0.6 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      const fade = 1 - p.life / p.max;
      g.globalAlpha = Math.min(1, fade * 1.6);
      g.fillStyle = p.color;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (p.kind === 'heart') {
        HEART.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) if (row[i] === 'X') g.fillRect(x - 3 + i, y - 3 + j, 1, 1);
        });
      } else if (p.kind === 'spark') {
        g.fillRect(x, y, 1, 1);
        if (fade > 0.5) g.fillRect(x - 1, y, 3, 1);
      } else {
        const w = Math.max(1, Math.round(p.size * Math.abs(Math.cos(p.rot))));
        g.fillRect(x, y, w, p.size);
      }
      next.push(p);
    }
    g.globalAlpha = 1;
    this.ps = next;
  }
}
