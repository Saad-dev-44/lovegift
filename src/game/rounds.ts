// The rounds of the Loyalty Test. Each one shows a screen, waits for the
// player (or plays itself in autoplay), records the answer and reacts.

import { HESITATION_MS, TOT_LIMIT_MS, totCards, type ExPick, type FirstPick, type TotPick } from '../shared/answers';
import type { GameContext } from './context';
import { button, el, emojiFor, replay, shuffle } from './dom';
import type { Ui } from './ui';

/** Resolves with the value of the button pressed and how long it took. */
function choose<T>(ctx: GameContext, options: Array<[HTMLElement, T]>, auto?: { ms: number; value: T }): Promise<{ value: T; ms: number }> {
  const t0 = performance.now();
  return new Promise((resolve) => {
    let done = false;
    const finish = (node: HTMLElement, value: T) => {
      if (done) return;
      done = true;
      node.classList.add('chosen');
      options.forEach(([b]) => b.setAttribute('disabled', ''));
      ctx.sfx('tap');
      resolve({ value, ms: Math.round(performance.now() - t0) });
    };
    for (const [node, value] of options) ctx.on(node, 'click', () => finish(node, value));
    if (auto && ctx.auto) {
      const target = options.find(([, v]) => v === auto.value)?.[0];
      ctx.later(Math.max(0, auto.ms - 160), () => target?.classList.add('pressing'));
      ctx.later(auto.ms, () => target && finish(target, auto.value));
    }
  });
}

// ---------------------------------------------------------------------------
// Title + oath

export async function titleScreen(ui: Ui, ctx: GameContext): Promise<void> {
  const { t, config } = ctx;
  const start = button('px-btn start-btn', t('startBtn'));
  const think = button('px-btn secondary think-btn', t('thinkBtn'));
  const actions = el('div', 'title-actions', start, think);
  const screen = el(
    'div',
    'screen title-screen',
    el('p', 'title-kicker', t('madeBy', { from: config.from.name })),
    el('h1', 'title-logo', t('loyaltyTest')),
    el(
      'div',
      'title-couple',
      el('figure', null, ui.portrait('from'), el('figcaption', null, config.from.name)),
      el('span', 'vs-heart', ui.heartImg(true, 'px-icon big beat')),
      el('figure', null, ui.portrait('to', 'idle0', true), el('figcaption', null, config.to.name)),
    ),
    el('p', 'warning', el('span', 'warn-icon', '⚠'), el('span', null, t('warning', { from: config.from.name }))),
    actions,
  );
  ui.show(screen);

  // "Let me think…" runs away from the finger.
  let dodges = 0;
  const dodge = () => {
    dodges++;
    const a = actions.getBoundingClientRect();
    const b = think.getBoundingClientRect();
    const x = (Math.random() - 0.5) * Math.max(0, a.width - b.width);
    const y = 8 + Math.random() * 46;
    think.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${(Math.random() * 10 - 5).toFixed(1)}deg)`;
    ctx.sfx('dodge');
  };
  ctx.on(think, 'pointerenter', dodge);
  ctx.on(think, 'pointerdown', (e) => {
    e.preventDefault();
    dodge();
  });

  await new Promise<void>((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      ctx.audio.unlock();
      resolve();
    };
    ctx.on(start, 'click', go);
    ctx.on(think, 'click', () => {
      // Keyboard users can reach it: it gives up.
      think.textContent = t('noBacking');
      ctx.later(900, go);
    });
    if (ctx.auto && !ctx.opts.record) {
      ctx.later(900, dodge);
      ctx.later(1500, dodge);
      ctx.later(2400, () => start.classList.add('pressing'));
      ctx.later(2600, go);
    }
    if (ctx.opts.record) ctx.on(screen, 'click', go);
  });
  void dodges;
  ctx.started = true;
  ctx.opts.onStart?.();
  ctx.music('test');
  ctx.sfx('meet');
  start.classList.add('chosen');
  ui.fx.hearts(16, ui.fx.at(start));
  await ctx.wait(350);
}

export async function oath(ui: Ui, ctx: GameContext): Promise<void> {
  const { t, config } = ctx;
  const ring = el('span', 'oath-ring');
  const heart = button('oath-heart', ring, ui.heartImg(true, 'px-icon huge'));
  heart.setAttribute('aria-label', t('oathHold'));
  const hint = el('p', 'oath-hint blink', t('oathHold'));
  const screen = el(
    'div',
    'screen oath-screen',
    el('h2', 'screen-title', t('oathTitle')),
    el('div', 'card oath-card', el('p', 'oath-text', `“${t('oathText', { from: config.from.name })}”`)),
    heart,
    hint,
  );
  ui.show(screen);
  ui.showHost();

  const HOLD = 1400;
  await new Promise<void>((resolve) => {
    let p = 0;
    let holding = false;
    let raf = 0;
    let last = 0;
    let done = false;
    let lastTick = 0;
    const frame = (now: number) => {
      const dt = now - last;
      last = now;
      p = Math.max(0, Math.min(1, p + (holding ? dt / HOLD : -dt / 500)));
      heart.style.setProperty('--p', p.toFixed(3));
      if (holding && now - lastTick > 160) {
        lastTick = now;
        ctx.sfx('tap');
        ctx.vibrate(8);
      }
      if (p >= 1 && !done) {
        done = true;
        cancelAnimationFrame(raf);
        resolve();
        return;
      }
      if (holding || p > 0) raf = requestAnimationFrame(frame);
      else raf = 0;
    };
    const down = (e?: Event) => {
      e?.preventDefault();
      if (done) return;
      holding = true;
      heart.classList.add('holding');
      hint.classList.remove('blink');
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const up = () => {
      if (done || !holding) return;
      holding = false;
      heart.classList.remove('holding');
      if (p < 1) {
        hint.textContent = t('oathKeep');
        hint.classList.add('blink');
      }
    };
    ctx.on(heart, 'pointerdown', down);
    ctx.on(window, 'pointerup', up);
    ctx.on(window, 'pointercancel', up);
    ctx.on(heart, 'keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      if (k === ' ' || k === 'Enter') down(e);
    });
    ctx.on(heart, 'keyup', up);
    ctx.on(heart, 'contextmenu', (e) => e.preventDefault());
    ctx.abort.signal.addEventListener('abort', () => cancelAnimationFrame(raf));
    if (ctx.auto) {
      ctx.later(700, () => down());
      ctx.later(700 + HOLD + 200, up);
    }
    if (!ctx.auto) heart.focus({ preventScroll: true });
  });
  heart.classList.remove('holding');
  heart.classList.add('sworn');
  ctx.sfx('memory');
  ui.fx.hearts(22, ui.fx.at(heart));
  ui.fx.sparks(14, ui.fx.at(heart));
  await ui.stamp(t('sworn'), 'gold', 1100);
  await ctx.wait(500);
}

// ---------------------------------------------------------------------------
// Round: the phone check

function clock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export async function phoneCheck(ui: Ui, ctx: GameContext, round: number): Promise<void> {
  const { t, config } = ctx;
  await ui.roundBanner(round, t('rPhone'));

  const icon = (kind: FirstPick) => {
    if (kind === 'from') {
      const c = ui.portrait('from', 'idle0', false, 1);
      c.classList.add('note-avatar');
      return c;
    }
    return el('span', 'note-avatar emoji', kind === 'ex' ? '👤' : '💪');
  };
  const notes = shuffle<{ kind: FirstPick; name: string; msg: string }>([
    { kind: 'from', name: `${config.from.name} ❤️`, msg: t('msgFrom') },
    { kind: 'ex', name: t('nEx'), msg: t('msgEx') },
    { kind: 'crush', name: t('nCrush'), msg: t('msgCrush') },
  ]);
  const list = el('div', 'notes');
  const screenEl = el('div', 'phone-screen', el('p', 'phone-time', clock()), list);
  const phone = el('div', 'phone', el('span', 'phone-notch'), screenEl);
  const prompt = el('p', 'screen-prompt', t('phoneAsk'));
  ui.show(el('div', 'screen phone-round', prompt, phone));

  const buttons: Array<[HTMLButtonElement, FirstPick]> = [];
  for (const n of notes) {
    await ctx.wait(620);
    const b = button('note', icon(n.kind), el('span', 'note-body', el('span', 'note-head', el('b', null, n.name), el('small', null, t('now'))), el('span', 'note-msg', n.msg)));
    b.disabled = true;
    list.append(b);
    buttons.push([b, n.kind]);
    replay(b, 'slide-in');
    ctx.sfx('buzz');
    ctx.vibrate([70, 50, 70]);
    replay(phone, 'buzzing');
  }
  buttons.forEach(([b]) => (b.disabled = false));
  const first = await choose<FirstPick>(ctx, buttons, { ms: 1500, value: 'from' });
  ctx.answers.first = { pick: first.value, ms: first.ms };
  ui.updateMeter();
  if (first.value === 'from') await ui.say(t.line('hFirstFrom'), 'happy');
  else await ui.say(t.line(first.value === 'ex' ? 'hFirstEx' : 'hFirstCrush'), 'shock', 2400);
  ctx.progress();

  // The ex writes again.
  const typing = el('div', 'chat-typing', el('i'), el('i'), el('i'));
  const thread = el('div', 'chat-thread', typing);
  const chat = el('div', 'chat', el('div', 'chat-head', el('span', 'note-avatar emoji', '👤'), el('b', null, t('nEx'))), thread);
  screenEl.replaceChildren(chat);
  replay(chat, 'enter');
  prompt.textContent = t('exAgain');
  ui.quiet();
  await ctx.wait(1100);
  typing.remove();
  thread.append(el('p', 'chat-bubble', t('exMsg2')));
  ctx.sfx('buzz');
  ctx.vibrate([70, 50, 70]);
  const block = button('px-btn ex-block', t('exBlock'));
  const read = button('px-btn secondary', t('exRead'));
  const reply = button('px-btn secondary', t('exReply'));
  const acts = el('div', 'ex-actions', block, read, reply);
  phone.after(acts);
  replay(acts, 'enter');
  const ex = await choose<ExPick>(
    ctx,
    [
      [block, 'block'],
      [read, 'read'],
      [reply, 'reply'],
    ],
    { ms: 900, value: 'block' },
  );
  ctx.answers.ex = { pick: ex.value, ms: ex.ms };
  ui.updateMeter();
  if (ex.value === 'block') {
    thread.append(el('p', 'chat-system', '🚫'));
    ui.fx.sparks(18, ui.fx.at(block));
    await ui.say(t('hBlock', { s: (ex.ms / 1000).toFixed(1) }), 'happy', 2400);
  } else if (ex.value === 'read') {
    thread.append(el('p', 'chat-seen', '✓✓'));
    await ui.say(t('hRead'), 'shock', 2400);
  } else {
    thread.append(el('p', 'chat-bubble mine', '…'));
    ui.shake(true);
    await ui.say(t('hReply'), 'shock', 2600);
  }
  ctx.progress();
}

// ---------------------------------------------------------------------------
// Round: this or that

export async function thisOrThat(ui: Ui, ctx: GameContext, round: number): Promise<void> {
  const { t, config } = ctx;
  const cards = totCards(config);
  if (!cards.length) return;
  await ui.roundBanner(round, t('rTot'));
  ctx.answers.tot = [];
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const timer = el('div', 'tot-timer', el('span'));
    timer.style.setProperty('--ms', `${TOT_LIMIT_MS}ms`);
    const a = button('tot-option tot-a', ui.portrait('from', 'idle0', false, 3), el('span', 'tot-label', config.from.name));
    const b = button('tot-option tot-b', el('span', 'tot-emoji', card.crush ? '⭐' : emojiFor(card.rival)), el('span', 'tot-label', card.rival));
    const screen = el(
      'div',
      'screen tot-round',
      el('p', 'screen-prompt', t('totAsk')),
      el('p', 'tot-count', `${i + 1}/${cards.length}`),
      el('div', 'tot-row', a, el('span', 'tot-or', t('or')), b),
      timer,
    );
    ui.show(screen);
    ui.quiet();
    replay(timer, 'run');
    ctx.sfx('tap');

    let timeoutId = 0;
    const timeout = new Promise<{ value: TotPick; ms: number }>((resolve) => {
      timeoutId = ctx.later(TOT_LIMIT_MS, () => {
        [a, b].forEach((x) => x.setAttribute('disabled', ''));
        resolve({ value: 'none', ms: TOT_LIMIT_MS });
      });
    });
    const autoMs = i === 0 ? 2800 : 750 + i * 90;
    const picked = await Promise.race([
      choose<TotPick>(
        ctx,
        [
          [a, 'a'],
          [b, 'b'],
        ],
        { ms: autoMs, value: 'a' },
      ),
      timeout,
    ]);
    ctx.cancel(timeoutId);
    timer.classList.add('stopped');
    ctx.answers.tot.push({ pick: picked.value, ms: picked.ms });
    ui.updateMeter();

    if (picked.value === 'a') {
      ui.fx.hearts(10, ui.fx.at(a));
      if (picked.ms > HESITATION_MS) {
        await ui.stamp(t('hesitation'), 'bad', 1300);
        await ui.say(t.line('hTotSlow'), 'shock', 1900);
      } else if (picked.ms < 1200) {
        void ui.stamp(t('instant'), 'good', 900);
        await ui.say(t.line('hTotA'), 'happy', 1500);
      } else await ui.say(t.line('hTotA'), 'happy', 1500);
    } else if (picked.value === 'b') {
      await ui.say(card.crush ? t.line('hTotCrush', { crush: card.rival }) : t.line('hTotB'), 'shock', 2100);
    } else {
      await ui.stamp(t('tooSlow'), 'bad', 1300);
      await ui.say(t.line('hTotSlow'), 'shock', 1800);
    }
  }
  ctx.progress();
}
