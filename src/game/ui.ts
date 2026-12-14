// The parts of the screen that stay up during the test: the loyalty meter, the
// round counter, the host (the buyer's character with a speech bubble), round
// banners, stamps, the mute button and the PREVIEW watermark.

import { drawPortrait, type CharFrame } from './art/characters';
import { heartBig, heartSmall } from './art/world';
import type { GameContext } from './context';
import { button, el, replay } from './dom';
import type { Fx } from './fx';

const SPEAKER_ON =
  '<svg viewBox="0 0 12 10" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z" fill="currentColor"/><path d="M6 3h1v4H6zM8 1h1v1H8zM9 2h1v6H9zM8 8h1v1H8zM10 0h1v1h-1zM11 1h1v8h-1zM10 9h1v1h-1z" fill="currentColor"/></svg>';
const SPEAKER_OFF =
  '<svg viewBox="0 0 12 10" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z" fill="currentColor"/><path d="M6 2h1v1H6zM7 3h1v1H7zM8 4h2v2H8zM10 3h1v1h-1zM11 2h1v1h-1zM7 6h1v1H7zM6 7h1v1H6zM10 6h1v1h-1zM11 7h1v1h-1z" fill="currentColor"/></svg>';

export type Mood = 'neutral' | 'happy' | 'shock';

/** A 34x34 tile with two small hearts on a diagonal, for the drifting background. */
function heartTile(theme: GameContext['theme']): string {
  const c = document.createElement('canvas');
  c.width = c.height = 34;
  const g = c.getContext('2d')!;
  const h = heartSmall(theme);
  g.drawImage(h, 3, 3);
  g.drawImage(h, 20, 20);
  return c.toDataURL();
}

export class Ui {
  readonly main: HTMLElement;
  private hud: HTMLElement;
  private bar: HTMLElement;
  private pct: HTMLElement;
  private roundEl: HTMLElement;
  private hostEl: HTMLElement;
  private hostImg: HTMLImageElement;
  private bubble: HTMLElement;
  private frames = new Map<string, string>();
  private shown = 100;
  private blinkTimer = 0;
  private moodTimer = 0;
  readonly heartUrl: string;
  readonly bigHeartUrl: string;

  constructor(
    readonly root: HTMLElement,
    private ctx: GameContext,
    readonly fx: Fx,
  ) {
    const { theme, config, t } = ctx;
    this.heartUrl = heartSmall(theme).toDataURL();
    this.bigHeartUrl = heartBig(theme).toDataURL();
    root.querySelector('.boot-loader')?.remove();
    root.dir = config.lang === 'ar' ? 'rtl' : 'ltr';
    root.lang = config.lang;
    root.classList.toggle('lang-ar', config.lang === 'ar');

    const bg = el('div', 'lt-bg');
    bg.style.setProperty('--heart', `url(${heartTile(theme)})`);
    this.bar = el('div', 'meter-fill');
    this.pct = el('span', 'meter-pct', '100%');
    this.roundEl = el('span', 'hud-round');
    this.hud = el(
      'div',
      'lt-hud hidden',
      el('div', 'meter', el('span', 'meter-label', this.heartImg(), t('loyalty')), el('div', 'meter-track', this.bar), this.pct),
      this.roundEl,
    );
    this.main = el('div', 'lt-main');
    this.hostImg = el('img', 'host-img px-img');
    this.hostImg.alt = config.from.name;
    this.bubble = el('div', 'host-bubble');
    this.bubble.setAttribute('aria-live', 'polite');
    this.hostEl = el('div', 'lt-host hidden', this.hostImg, this.bubble);
    root.append(bg, this.hud, this.main, this.hostEl);
    this.setFrame('idle0');

    if (!ctx.opts.hideMute) root.append(this.muteButton());
    if (ctx.opts.preview) root.append(el('div', 'watermark', t('preview')));
  }

  // ---------------------------------------------------------------- helpers

  heartImg(big = false, cls = 'px-icon'): HTMLImageElement {
    const img = el('img', cls);
    img.src = big ? this.bigHeartUrl : this.heartUrl;
    img.alt = '';
    img.draggable = false;
    return img;
  }

  portrait(which: 'from' | 'to', frame: CharFrame = 'idle0', flip = false, scale = 4): HTMLCanvasElement {
    const c = drawPortrait(this.ctx.config[which].look, scale, frame, flip);
    c.className = 'px-portrait';
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  /** Replaces the main area with a new screen. */
  show(screen: HTMLElement): HTMLElement {
    this.main.replaceChildren(screen);
    replay(screen, 'enter');
    return screen;
  }

  shake(strong = false): void {
    replay(this.root, strong ? 'shake-hard' : 'shake');
  }

  flash(color: 'red' | 'white' | 'gold' = 'white'): void {
    const f = el('div', `flash flash-${color}`);
    this.root.append(f);
    this.ctx.later(500, () => f.remove());
  }

  /** A stamp that slams onto the screen ("HESITATION DETECTED"). */
  stamp(text: string, kind: 'good' | 'bad' | 'gold' = 'bad', ms = 1300): Promise<void> {
    const s = el('div', `stamp stamp-${kind}`, text);
    this.root.append(s);
    this.ctx.sfx(kind === 'bad' ? 'dodge' : 'grow');
    this.ctx.vibrate(kind === 'bad' ? [40, 30, 40] : 20);
    this.ctx.later(ms, () => {
      s.classList.add('leave');
      this.ctx.later(300, () => s.remove());
    });
    return this.ctx.wait(Math.min(ms, 700));
  }

  /** A floating "-12" next to the meter. */
  private delta(n: number): void {
    const d = el('div', `delta ${n < 0 ? 'neg' : 'pos'}`, `${n > 0 ? '+' : ''}${n}`);
    this.hud.append(d);
    this.ctx.later(1100, () => d.remove());
  }

  // ---------------------------------------------------------------- HUD

  showHud(): void {
    this.hud.classList.remove('hidden');
  }

  hideHud(): void {
    this.hud.classList.add('hidden');
  }

  setRound(n: number, total: number): void {
    this.roundEl.textContent = this.ctx.t('roundShort', { n, total });
  }

  /** Moves the meter to the current score, with drama if it dropped. */
  updateMeter(): void {
    const score = this.ctx.score;
    const diff = score - this.shown;
    this.shown = score;
    this.bar.style.setProperty('--v', String(score / 100));
    this.pct.textContent = `${score}%`;
    this.hud.dataset.level = score >= 85 ? 'high' : score >= 65 ? 'mid' : 'low';
    if (diff < 0) {
      this.delta(diff);
      replay(this.hud, 'hit');
      this.flash('red');
      this.shake();
      this.ctx.vibrate([60, 40, 60]);
    } else if (diff > 0) this.delta(diff);
  }

  // ---------------------------------------------------------------- host

  private setFrame(frame: CharFrame): void {
    let url = this.frames.get(frame);
    if (!url) {
      url = drawPortrait(this.ctx.config.from.look, 4, frame, false).toDataURL();
      this.frames.set(frame, url);
    }
    this.hostImg.src = url;
  }

  showHost(): void {
    this.hostEl.classList.remove('hidden');
    const blink = () => {
      if (!this.ctx.alive) return;
      if (!this.moodTimer) {
        this.setFrame('blink');
        this.ctx.later(140, () => {
          if (!this.moodTimer) this.setFrame('idle0');
        });
      }
      this.blinkTimer = this.ctx.later(2600 + Math.random() * 2200, blink);
    };
    if (!this.blinkTimer) this.blinkTimer = this.ctx.later(1800, blink);
  }

  hideHost(): void {
    this.hostEl.classList.add('hidden');
    this.bubble.classList.remove('show');
  }

  /** The host says something, with a face to match. */
  say(text: string, mood: Mood = 'neutral', ms = 2200): Promise<void> {
    this.showHost();
    this.bubble.textContent = text;
    this.bubble.dataset.mood = mood;
    replay(this.bubble, 'show');
    replay(this.hostImg, mood === 'shock' ? 'jolt' : 'hop');
    if (this.moodTimer) this.ctx.cancel(this.moodTimer);
    this.setFrame(mood === 'happy' ? 'cheer' : mood === 'shock' ? 'fall' : 'idle0');
    this.moodTimer = this.ctx.later(Math.max(900, ms - 300), () => {
      this.moodTimer = 0;
      this.setFrame('idle0');
    });
    if (mood === 'happy') this.fx.hearts(8, this.fx.at(this.hostImg));
    return this.ctx.wait(ms);
  }

  quiet(): void {
    this.bubble.classList.remove('show');
  }

  // ---------------------------------------------------------------- banners

  /** Full-screen "ROUND 2 / CHOOSE. FAST." slam. */
  async roundBanner(n: number, title: string): Promise<void> {
    const { ctx } = this;
    this.quiet();
    const b = el('div', 'round-banner', el('p', 'rb-kicker', ctx.t('roundOf', { n })), el('h2', 'rb-title', title));
    this.root.append(b);
    ctx.sfx('level');
    ctx.vibrate(30);
    this.shake();
    await ctx.wait(ctx.auto ? 1500 : 1700);
    b.classList.add('leave');
    await ctx.wait(280);
    b.remove();
  }

  // ---------------------------------------------------------------- mute

  private muteButton(): HTMLButtonElement {
    const { ctx } = this;
    const btn = button('mute-btn px-btn small');
    const render = () => {
      const muted = ctx.audio.muted;
      btn.innerHTML = muted ? SPEAKER_OFF : SPEAKER_ON; // static markup, no user text
      const label = ctx.t(muted ? 'unmute' : 'mute');
      btn.setAttribute('aria-label', label);
      btn.title = label;
    };
    ctx.on(btn, 'click', (e) => {
      e.stopPropagation();
      ctx.audio.unlock();
      ctx.audio.setMuted(!ctx.audio.muted);
      render();
      btn.blur();
    });
    render();
    return btn;
  }
}
