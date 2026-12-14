// The end of the test: the verdict, the big question (with the NO button that
// runs away), the celebration, the certificate and what to do next.

import { tierOf } from '../shared/answers';
import { daysTogether } from '../shared/config';
import { formatDate, formatNumber } from '../shared/i18n';
import { renderCertificate, shareCanvas } from './cert';
import type { GameContext } from './context';
import { button, el, replay } from './dom';
import type { Ui } from './ui';

// ---------------------------------------------------------------------------
// Verdict

export async function verdict(ui: Ui, ctx: GameContext): Promise<void> {
  const { t } = ctx;
  const score = ctx.score;
  const tier = tierOf(score);
  ui.hideHud();
  ui.quiet();
  const num = el('p', 'verdict-num', '0%');
  const fill = el('div', 'meter-fill');
  const screen = el(
    'div',
    'screen verdict-screen',
    el('p', 'verdict-kicker blink', t('calculating')),
    el('div', 'verdict-couple', ui.portrait('to', 'idle0', false, 5)),
    num,
    el('div', 'meter-track big', fill),
    el('p', 'verdict-label', t('yourScore')),
  );
  ui.show(screen);
  ctx.audio.duck(true);

  // Count up with a drum roll, slowing down near the end.
  const total = 2600;
  const t0 = performance.now();
  let lastDrum = 0;
  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      if (!ctx.alive) return;
      const p = Math.min(1, (now - t0) / total);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(eased * score);
      num.textContent = `${v}%`;
      fill.style.setProperty('--v', String(v / 100));
      const gap = 60 + p * 200;
      if (now - lastDrum > gap) {
        lastDrum = now;
        ctx.sfx('drum');
      }
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
  ctx.audio.duck(false);
  screen.querySelector('.verdict-kicker')?.classList.remove('blink');
  ctx.sfx('thump');
  ui.shake(true);
  replay(num, 'pop');
  const good = score >= 85;
  ui.flash(good ? 'gold' : 'red');
  if (good) {
    ctx.sfx('chime');
    ui.fx.confetti(90);
  }
  const stamp = el('div', `verdict-stamp ${good ? 'good' : 'bad'}`, t(`tier_${tier}`));
  screen.append(stamp);
  replay(stamp, 'slam');
  ctx.answers.done = true;
  ctx.progress();
  await ctx.wait(900);
  await ui.say(t(`hTier_${tier}`), good ? 'happy' : 'shock', 2600);
}

// ---------------------------------------------------------------------------
// The big question

export function bigQuestion(ui: Ui, ctx: GameContext): Promise<void> {
  const { text, t } = ctx;
  ui.hideHost();
  ui.hideHud();
  const intro = el('p', 'q-intro', t('lastQuestion'));
  const qText = el('h1', 'q-text');
  const panel = el('div', 'card q-panel', el('div', 'q-couple', ui.portrait('from', 'idle0'), ui.heartImg(true, 'px-icon big beat'), ui.portrait('to', 'idle0', true)), intro, qText);
  const yes = button('px-btn q-yes', text.yesLabel);
  const no = button('px-btn q-no secondary', ctx.noLabel(0));
  const arena = el('div', 'q-arena hidden', el('div', 'q-buttons', yes, no));
  const screen = el('div', 'screen question-screen', panel, arena);
  ui.show(screen);
  ctx.music('question');

  // Typewriter reveal.
  const chars = Array.from(ctx.question());
  let shown = 0;
  const typer = window.setInterval(() => {
    if (!ctx.alive) return window.clearInterval(typer);
    shown++;
    qText.textContent = chars.slice(0, shown).join('');
    if (shown % 2 === 0) ctx.sfx('tap');
    if (shown >= chars.length) window.clearInterval(typer);
  }, 55);
  ctx.abort.signal.addEventListener('abort', () => window.clearInterval(typer));
  ctx.later(900 + chars.length * 55, () => arena.classList.remove('hidden'));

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
    const pointer = px !== undefined && py !== undefined ? { x: px - a.left, y: py - a.top } : { x: nb.x + nb.w / 2, y: nb.y + nb.h / 2 };
    let best = { x: 0, y: 0, score: -Infinity };
    for (let i = 0; i < 24; i++) {
      const x = 6 + Math.random() * Math.max(1, a.width - nb.w - 12);
      const y = 6 + Math.random() * Math.max(1, a.height - nb.h - 12);
      const overlapsYes = x < yb.x + yb.w + 8 && x + nb.w > yb.x - 8 && y < yb.y + yb.h + 8 && y + nb.h > yb.y - 8;
      const dist = Math.hypot(x + nb.w / 2 - pointer.x, y + nb.h / 2 - pointer.y);
      const score = dist - (overlapsYes ? 1000 : 0);
      if (score > best.score) best = { x, y, score };
    }
    no.classList.add('running');
    no.style.left = `${best.x}px`;
    no.style.top = `${best.y}px`;
  };

  const near = (e: Event) => {
    const pe = e as PointerEvent;
    if (free) return;
    const r = no.getBoundingClientRect();
    const reach = Math.max(r.width, r.height) / 2 + (pe.pointerType === 'mouse' ? 26 : 34);
    if (Math.hypot(pe.clientX - (r.left + r.width / 2), pe.clientY - (r.top + r.height / 2)) < reach) dodge(pe.clientX, pe.clientY);
  };

  return new Promise((resolve) => {
    let answered = false;
    const answer = (e?: Event) => {
      if (answered) return;
      // A finger that just chased NO away must not land on YES by accident.
      if (e && performance.now() - lastDodge < 250) return;
      answered = true;
      window.clearInterval(typer);
      yes.classList.add('chosen');
      resolve();
    };
    ctx.on(screen, 'pointermove', near);
    ctx.on(screen, 'pointerdown', near);
    ctx.on(no, 'pointerenter', (e) => dodge((e as PointerEvent).clientX, (e as PointerEvent).clientY));
    ctx.on(no, 'focus', () => {
      if (!free) dodge();
    });
    ctx.on(no, 'click', (e) => {
      if (free) answer(e);
      else {
        e.preventDefault();
        dodge();
      }
    });
    ctx.on(yes, 'click', (e) => answer(e));
    if (ctx.auto) void autoAnswer(ctx, arena, yes, no, () => dodge(), () => answer(), chars.length);
  });
}

/** Autoplay: a little pixel hand chases NO a few times, then taps YES. */
async function autoAnswer(ctx: GameContext, arena: HTMLElement, yes: HTMLElement, no: HTMLElement, dodge: () => void, answer: () => void, len: number): Promise<void> {
  const hand = el('div', 'fake-hand', '\u{1F446}');
  arena.append(hand);
  const moveTo = async (target: HTMLElement, ms: number) => {
    const a = arena.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    hand.style.transitionDuration = `${ms}ms`;
    hand.style.left = `${r.left - a.left + r.width / 2}px`;
    hand.style.top = `${r.top - a.top + r.height / 2}px`;
    await ctx.wait(ms);
  };
  await ctx.wait(1600 + len * 55);
  for (let i = 0; i < 5; i++) {
    await moveTo(no, i === 0 ? 650 : 400);
    dodge();
    await ctx.wait(i < 2 ? 480 : 280);
  }
  await ctx.wait(400);
  await moveTo(yes, 600);
  hand.classList.add('press');
  await ctx.wait(240);
  answer();
}

// ---------------------------------------------------------------------------
// After YES

export async function celebrate(ui: Ui, ctx: GameContext): Promise<void> {
  const { config, text } = ctx;
  ctx.opts.onAnswer?.({ noAttempts: ctx.noAttempts });
  ctx.music('win', () => ctx.music('celebrate'));
  ui.flash('white');
  ui.shake(true);
  ctx.vibrate([80, 60, 80, 60, 200]);
  ui.fx.hearts(30);
  ui.fx.confetti(120);
  const loop = () => {
    if (!ctx.alive) return;
    ui.fx.firework();
    ctx.later(700 + Math.random() * 500, loop);
  };
  loop();
  const yay = el('div', 'yay', ctx.say(text.yay));
  ui.root.append(yay);
  await ctx.wait(1900);
  yay.classList.add('leave');
  await ctx.wait(350);
  yay.remove();
  if (config.joke) {
    ui.show(el('div', 'screen joke-screen', el('div', 'card joke-card', el('p', 'card-kicker', text.ps), el('p', 'card-text', config.joke))));
    await ctx.wait(ctx.auto ? 3400 : 3600);
  }
}

export async function finale(ui: Ui, ctx: GameContext, onReplay: () => void): Promise<void> {
  const { config, t } = ctx;
  const score = ctx.score;
  const days = daysTogether(config.metDate);
  const together =
    config.metDate && days !== null
      ? `${formatDate(config.metDate, config.lang)} · ${t('daysTogether', { n: formatNumber(days, config.lang) })}`
      : '';

  const certImg = el('img', 'cert-img');
  certImg.alt = `${t('certTitle')}: ${score}%`;
  const save = button('px-btn cert-save', t('saveCert'));
  save.disabled = true;
  const makeUrl = ctx.opts.makeYoursUrl ?? '/?ref=game';
  const make = el('a', ctx.opts.replyUrl ? 'px-btn send-back' : 'px-btn secondary', ctx.opts.replyUrl ? t('sendBack', { from: config.from.name }) : t('makeYours'));
  make.href = ctx.opts.replyUrl ?? makeUrl;
  make.target = '_top';
  const again = button('px-btn secondary', t('playAgain'));
  ctx.on(again, 'click', onReplay);
  const credit = el('a', 'credit', t('madeWith'));
  credit.href = makeUrl;
  credit.target = '_top';

  ui.show(
    el(
      'div',
      'screen finale-screen',
      el('div', 'cert-frame', certImg),
      el(
        'div',
        'card finale',
        ctx.opts.answerShared ? el('p', 'finale-note', t('answerSent', { from: config.from.name })) : null,
        together ? el('p', 'finale-days', together) : null,
        el('div', 'finale-actions', save, make, again),
        credit,
      ),
    ),
  );

  const canvas = await renderCertificate(config, score);
  if (!ctx.alive) return;
  certImg.src = canvas.toDataURL('image/png');
  save.disabled = false;
  ctx.on(save, 'click', () => void shareCanvas(canvas, 'loyalty-certificate.png', t('shareCertText', { score, from: config.from.name })));
}

// ---------------------------------------------------------------------------
// End of the free preview: the host page decides what to offer.

export function previewEnd(ui: Ui, ctx: GameContext): void {
  const { t, opts } = ctx;
  ui.hideHost();
  const content = opts.previewEnd ?? { title: t('previewEndTitle'), text: t('previewEndText'), actions: [] };
  const actions = content.actions.map((a) => {
    const b = a.href ? el('a', a.primary ? 'px-btn' : 'px-btn secondary', a.label) : button(a.primary ? 'px-btn' : 'px-btn secondary', a.label);
    if (b instanceof HTMLAnchorElement) {
      b.href = a.href!;
      b.target = '_top';
    }
    if (a.onClick) ctx.on(b, 'click', a.onClick);
    return b;
  });
  ui.show(
    el(
      'div',
      'screen preview-end-screen',
      el(
        'div',
        'card preview-end',
        el('div', 'q-couple', ui.portrait('from'), ui.heartImg(true, 'px-icon big beat'), ui.portrait('to', 'idle0', true)),
        el('p', 'card-kicker', content.title),
        el('p', 'card-text', content.text),
        actions.length ? el('div', 'finale-actions', ...actions) : null,
      ),
    ),
  );
  opts.onPreviewEnd?.();
}
