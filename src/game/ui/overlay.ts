// The HTML layer on top of the game canvas: title screen, HUD, banners,
// memory cards, the big question and the finale. Every piece of user text is
// inserted with textContent, never as HTML.

import { daysTogether } from '../../shared/config';
import { formatDate, formatNumber } from '../../shared/i18n';
import { drawPortrait } from '../art/characters';
import { heartBig, heartSmall } from '../art/world';
import type { GameContext } from '../context';

type Child = Node | string | null | undefined | false;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    e.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

const SPEAKER_ON =
  '<svg viewBox="0 0 12 10" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z" fill="currentColor"/><path d="M6 3h1v4H6zM8 1h1v1H8zM9 2h1v6H9zM8 8h1v1H8zM10 0h1v1h-1zM11 1h1v8h-1zM10 9h1v1h-1z" fill="currentColor"/></svg>';
const SPEAKER_OFF =
  '<svg viewBox="0 0 12 10" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z" fill="currentColor"/><path d="M6 2h1v1H6zM7 3h1v1H7zM8 4h2v2H8zM10 3h1v1h-1zM11 2h1v1h-1zM7 6h1v1H7zM6 7h1v1H6zM10 6h1v1h-1zM11 7h1v1h-1z" fill="currentColor"/></svg>';

export class Overlay {
  private hud: HTMLElement | null = null;
  private hudCount: HTMLElement | null = null;
  private hudLevel: HTMLElement | null = null;
  private hintEl: HTMLElement | null = null;
  private muteBtn: HTMLButtonElement;
  private heartUrl: string;
  private bigHeartUrl: string;

  constructor(
    private root: HTMLElement,
    private ctx: GameContext,
  ) {
    const { theme, config } = ctx;
    const s = root.style;
    s.setProperty('--c-primary', theme.colors.primary);
    s.setProperty('--c-primary-dark', theme.colors.primaryDark);
    s.setProperty('--c-accent', theme.colors.accent);
    s.setProperty('--c-card', theme.colors.card);
    s.setProperty('--c-ink', theme.colors.ink);
    s.setProperty('--c-heart', theme.colors.heart);
    root.dir = config.lang === 'ar' ? 'rtl' : 'ltr';
    root.lang = config.lang;
    root.classList.toggle('lang-ar', config.lang === 'ar');
    this.heartUrl = heartSmall(theme).toDataURL();
    this.bigHeartUrl = heartBig(theme).toDataURL();
    root.querySelector('.boot-loader')?.remove();

    this.muteBtn = el('button', 'mute-btn px-btn small');
    this.muteBtn.type = 'button';
    this.muteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.audio.unlock();
      ctx.audio.setMuted(!ctx.audio.muted);
      this.renderMute();
      // Don't keep focus: Space must jump, not toggle the sound again.
      this.muteBtn.blur();
    });
    this.muteBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.renderMute();
    root.append(this.muteBtn);
  }

  private renderMute(): void {
    const muted = this.ctx.audio.muted;
    this.muteBtn.innerHTML = muted ? SPEAKER_OFF : SPEAKER_ON; // static markup, no user text
    const label = this.ctx.t(muted ? 'unmute' : 'mute');
    this.muteBtn.setAttribute('aria-label', label);
    this.muteBtn.title = label;
    this.muteBtn.classList.toggle('is-muted', muted);
  }

  private heartImg(big = false, cls = 'px-icon'): HTMLImageElement {
    const img = el('img', cls);
    img.src = big ? this.bigHeartUrl : this.heartUrl;
    img.alt = '';
    img.draggable = false;
    return img;
  }

  private portrait(which: 'from' | 'to', flip = false, frame: 'idle0' | 'cheer' = 'idle0'): HTMLCanvasElement {
    const c = drawPortrait(this.ctx.config[which].look, 4, frame, flip);
    c.className = 'px-portrait';
    return c;
  }

  // -------------------------------------------------------------------------
  // Title

  showTitle(auto: boolean): Promise<void> {
    const { t, config } = this.ctx;
    const tap = el('p', 'tap-start blink', t('tapToStart'));
    const screen = el(
      'div',
      'screen title-screen',
      el(
        'div',
        'title-top pop-in',
        el('p', 'eyebrow', t('madeFor')),
        el('h1', 'title-name', config.to.name),
        el('p', 'title-by', this.heartImg(), t('withLove', { from: config.from.name })),
      ),
      el('div', 'title-bottom', tap),
    );
    screen.setAttribute('role', 'button');
    screen.tabIndex = 0;
    this.root.append(screen);
    screen.focus({ preventScroll: true });
    return new Promise((resolve) => {
      const go = (e?: Event) => {
        e?.preventDefault();
        cleanup();
        this.ctx.audio.unlock();
        screen.classList.add('fade-out');
        window.setTimeout(() => screen.remove(), 350);
        resolve();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') go(e);
      };
      const cleanup = () => {
        screen.removeEventListener('click', go);
        window.removeEventListener('keydown', onKey);
      };
      screen.addEventListener('click', go);
      window.addEventListener('keydown', onKey);
      if (auto) window.setTimeout(() => go(), 1800);
    });
  }

  // -------------------------------------------------------------------------
  // HUD

  showHud(level: number): void {
    if (!this.hud) {
      this.hudCount = el('span', 'hud-count', '0/5');
      this.hudLevel = el('span', 'hud-level');
      this.hud = el('div', 'hud', el('div', 'hud-hearts', this.heartImg(), this.hudCount), this.hudLevel);
      this.root.append(this.hud);
    }
    this.hudLevel!.textContent = this.ctx.t('level', { n: level + 1 });
    this.setHearts(0, 5);
    this.hud.classList.remove('hidden');
  }

  hideHud(): void {
    this.hud?.classList.add('hidden');
  }

  setHearts(n: number, total: number): void {
    if (!this.hudCount || !this.hud) return;
    this.hudCount.textContent = `${n}/${total}`;
    const hearts = this.hud.querySelector('.hud-hearts');
    hearts?.classList.remove('bump');
    void (hearts as HTMLElement | null)?.offsetWidth;
    hearts?.classList.add('bump');
  }

  // -------------------------------------------------------------------------
  // Banners, hints, toasts

  async banner(kicker: string, title: string, sub?: string, ms = 1700): Promise<void> {
    const b = el('div', 'banner', el('p', 'banner-kicker', kicker), el('h2', 'banner-title', title), sub ? el('p', 'banner-sub', sub) : null);
    this.root.append(b);
    await wait(ms);
    b.classList.add('leave');
    await wait(320);
    b.remove();
  }

  hint(text: string | null): void {
    if (!text) {
      const h = this.hintEl;
      this.hintEl = null;
      if (h) {
        h.classList.add('leave');
        window.setTimeout(() => h.remove(), 300);
      }
      return;
    }
    if (this.hintEl) {
      this.hintEl.querySelector('.hint-text')!.textContent = text;
      return;
    }
    this.hintEl = el('div', 'hint', el('span', 'hint-finger', '\u{1F446}'), el('span', 'hint-text', text));
    this.root.append(this.hintEl);
  }

  async toast(text: string, ms = 2200): Promise<void> {
    const tEl = el('div', 'toast', text);
    this.root.append(tEl);
    await wait(ms);
    tEl.classList.add('leave');
    await wait(300);
    tEl.remove();
  }

  // -------------------------------------------------------------------------
  // Memory cards

  memory(text: string, n: number, total: number, auto: boolean): Promise<void> {
    const { t } = this.ctx;
    const card = el(
      'div',
      'card memory-card pop-in',
      el('div', 'card-heart', this.heartImg(true, 'px-icon big')),
      el('p', 'card-kicker', t('memory', { n, total })),
      el('p', 'card-text', text),
      el('p', 'card-hint blink', t('tapToContinue')),
    );
    const layer = el('div', 'screen card-layer', card);
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-live', 'assertive');
    this.root.append(layer);
    const opened = performance.now();
    return new Promise((resolve) => {
      let done = false;
      const close = (e?: Event) => {
        if (done) return;
        if (e && performance.now() - opened < 650) return; // ignore leftover jump taps
        e?.preventDefault();
        e?.stopPropagation();
        done = true;
        window.removeEventListener('keydown', onKey);
        card.classList.add('pop-out');
        layer.classList.add('fade-out');
        window.setTimeout(() => layer.remove(), 260);
        this.ctx.sfx('card');
        resolve();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') close(e);
      };
      layer.addEventListener('click', close);
      layer.addEventListener('pointerdown', (e) => e.stopPropagation());
      window.addEventListener('keydown', onKey);
      if (auto) window.setTimeout(() => close(), Math.min(5200, 1900 + text.length * 38));
    });
  }

  async levelComplete(): Promise<void> {
    const hearts = el('div', 'lc-hearts');
    for (let i = 0; i < 5; i++) {
      const img = this.heartImg(false, 'px-icon');
      img.style.animationDelay = `${120 + i * 110}ms`;
      hearts.append(img);
    }
    const b = el('div', 'banner level-complete', el('h2', 'banner-title', this.ctx.t('levelComplete')), hearts);
    this.root.append(b);
    await wait(1800);
    b.classList.add('leave');
    await wait(320);
    b.remove();
  }

  // -------------------------------------------------------------------------
  // The question

  question(auto: boolean): Promise<void> {
    const { ctx } = this;
    const { config, text } = ctx;
    const intro = el('p', 'q-intro', ctx.say(text.askIntro, { from: config.from.name }));
    const qText = el('h1', 'q-text');
    const panel = el('div', 'card q-panel pop-in', intro, qText);
    const yes = el('button', 'px-btn q-yes', text.yesLabel);
    const no = el('button', 'px-btn q-no secondary', ctx.noLabel(0));
    yes.type = 'button';
    no.type = 'button';
    const arena = el('div', 'q-arena', el('div', 'q-buttons', yes, no));
    const screen = el('div', 'screen question-screen', panel, arena);
    this.root.append(screen);

    // Typewriter reveal of the question.
    const q = ctx.question();
    const chars = Array.from(q);
    let shown = 0;
    const typer = window.setInterval(() => {
      shown++;
      qText.textContent = chars.slice(0, shown).join('');
      if (shown % 2 === 0) ctx.sfx('tap');
      if (shown >= chars.length) window.clearInterval(typer);
    }, 55);
    arena.classList.add('hidden');
    window.setTimeout(() => arena.classList.remove('hidden'), 900 + chars.length * 55);

    let yesScale = 1;
    let noScale = 1;
    let dodges = 0;
    let lastDodge = 0;
    let free = false;

    const rectIn = (r: DOMRect, a: DOMRect) => ({ x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height });

    const dodge = (px?: number, py?: number) => {
      if (free) return;
      const now = performance.now();
      if (now - lastDodge < 90) return;
      lastDodge = now;
      dodges++;
      ctx.noAttempts = dodges;
      if (dodges >= 12) {
        // It gives up and becomes a second YES.
        free = true;
        no.textContent = text.yesLabel;
        no.classList.remove('secondary');
        no.classList.add('q-yes');
        ctx.sfx('grow');
        return;
      }
      ctx.sfx('dodge');
      yesScale = Math.min(2.3, yesScale + 0.12);
      noScale = Math.max(0.5, noScale * 0.9);
      yes.style.setProperty('--s', String(yesScale));
      no.style.setProperty('--s', String(noScale));
      no.textContent = ctx.noLabel(dodges);

      const a = arena.getBoundingClientRect();
      const nb = rectIn(no.getBoundingClientRect(), a);
      const yb = rectIn(yes.getBoundingClientRect(), a);
      const w = nb.w;
      const h = nb.h;
      const pointer = px !== undefined && py !== undefined ? { x: px - a.left, y: py - a.top } : { x: nb.x + w / 2, y: nb.y + h / 2 };
      let best = { x: 0, y: 0, score: -Infinity };
      for (let i = 0; i < 24; i++) {
        const x = 6 + Math.random() * Math.max(1, a.width - w - 12);
        const y = 6 + Math.random() * Math.max(1, a.height - h - 12);
        const overlapsYes = x < yb.x + yb.w + 8 && x + w > yb.x - 8 && y < yb.y + yb.h + 8 && y + h > yb.y - 8;
        const dist = Math.hypot(x + w / 2 - pointer.x, y + h / 2 - pointer.y);
        const score = dist - (overlapsYes ? 1000 : 0);
        if (score > best.score) best = { ...best, x, y, score };
      }
      no.classList.add('running');
      no.style.left = `${best.x}px`;
      no.style.top = `${best.y}px`;
    };

    const near = (e: PointerEvent) => {
      if (free) return;
      const r = no.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const reach = Math.max(r.width, r.height) / 2 + (e.pointerType === 'mouse' ? 26 : 34);
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < reach) dodge(e.clientX, e.clientY);
    };

    return new Promise((resolve) => {
      let answered = false;
      const answer = (e?: Event) => {
        if (answered) return;
        // A finger that just chased NO away must not land on YES by accident.
        if (e && performance.now() - lastDodge < 250) return;
        answered = true;
        window.clearInterval(typer);
        screen.removeEventListener('pointermove', near);
        screen.removeEventListener('pointerdown', near);
        yes.classList.add('chosen');
        screen.classList.add('fade-out');
        window.setTimeout(() => screen.remove(), 400);
        resolve();
      };
      screen.addEventListener('pointermove', near);
      screen.addEventListener('pointerdown', near);
      no.addEventListener('pointerenter', (e) => dodge(e.clientX, e.clientY));
      no.addEventListener('focus', () => {
        if (!free) dodge();
      });
      no.addEventListener('click', (e) => {
        if (free) answer(e);
        else {
          e.preventDefault();
          dodge();
        }
      });
      yes.addEventListener('click', (e) => answer(e));
      if (auto) void this.autoAnswer(arena, yes, no, () => dodge(), () => answer());
    });
  }

  /** Record mode: a little pixel hand chases NO a few times, then taps YES. */
  private async autoAnswer(arena: HTMLElement, yes: HTMLElement, no: HTMLElement, dodge: () => void, answer: () => void): Promise<void> {
    const hand = el('div', 'fake-hand', '\u{1F446}');
    arena.append(hand);
    const moveTo = async (target: HTMLElement, ms: number) => {
      const a = arena.getBoundingClientRect();
      const r = target.getBoundingClientRect();
      hand.style.transitionDuration = `${ms}ms`;
      hand.style.left = `${r.left - a.left + r.width / 2}px`;
      hand.style.top = `${r.top - a.top + r.height / 2}px`;
      await wait(ms);
    };
    await wait(2600 + Array.from(this.ctx.question()).length * 55);
    for (let i = 0; i < 7; i++) {
      await moveTo(no, i === 0 ? 700 : 420);
      dodge();
      await wait(i < 3 ? 520 : 300);
    }
    await wait(500);
    await moveTo(yes, 650);
    hand.classList.add('press');
    await wait(260);
    answer();
  }

  // -------------------------------------------------------------------------
  // After YES

  async yay(): Promise<void> {
    const b = el('div', 'yay', this.ctx.say(this.ctx.text.yay));
    this.root.append(b);
    await wait(1900);
    b.classList.add('leave');
    await wait(350);
    b.remove();
  }

  async joke(auto: boolean): Promise<void> {
    const { config, text } = this.ctx;
    if (!config.joke) return;
    const card = el('div', 'card joke-card pop-in', el('p', 'card-kicker', text.ps), el('p', 'card-text', config.joke));
    const layer = el('div', 'screen card-layer soft', card);
    this.root.append(layer);
    await wait(auto ? 3600 : 3200);
    card.classList.add('pop-out');
    layer.classList.add('fade-out');
    await wait(300);
    layer.remove();
  }

  finale(onReplay: () => void): void {
    const { ctx } = this;
    const { config, t } = ctx;
    const days = daysTogether(config.metDate);
    const together =
      config.metDate && days !== null
        ? `${t('sinceLong', { date: formatDate(config.metDate, config.lang) })} · ${t('daysTogether', { n: formatNumber(days, config.lang) })}`
        : '';
    const replay = el('button', 'px-btn secondary', t('playAgain'));
    replay.type = 'button';
    replay.addEventListener('click', onReplay);
    const make = el('a', 'px-btn', t('makeYours'), ' ', this.heartImg());
    make.href = ctx.opts.makeYoursUrl ?? '/?ref=game';
    make.target = '_top';
    const credit = el('a', 'credit', t('madeWith'));
    credit.href = make.href;
    credit.target = '_top';
    const panel = el(
      'div',
      'card finale pop-in',
      el('div', 'finale-couple', this.portrait('from'), this.heartImg(true, 'px-icon big beat'), this.portrait('to', true)),
      el('p', 'finale-names', `${config.from.name} + ${config.to.name}`),
      together ? el('p', 'finale-days', together) : null,
      el('p', 'finale-by', t('madeWithLoveBy', { from: config.from.name })),
      el('div', 'finale-actions', make, replay),
      credit,
    );
    this.root.append(el('div', 'screen finale-layer', panel));
  }

  // -------------------------------------------------------------------------
  // Free preview (paywall UI arrives with the builder)

  previewEnd(): void {
    const panel = el(
      'div',
      'card preview-end pop-in',
      el('p', 'card-kicker', 'PREVIEW'),
      el('p', 'card-text', 'That was level 1. Unlock the full game to play all 3 levels and the big question.'),
    );
    this.root.append(el('div', 'screen card-layer', panel));
  }

  clear(): void {
    this.root.querySelectorAll('.screen, .banner, .toast, .hint, .yay').forEach((n) => n.remove());
    this.hintEl = null;
  }
}
