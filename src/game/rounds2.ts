// Rounds 3-5: the quiz, the lie detector and "would you still love me if...".

import type { GameContext } from './context';
import { button, el, emojiFor, replay, shuffle } from './dom';
import type { Ui } from './ui';

function pickOnce<T>(ctx: GameContext, options: Array<[HTMLElement, T]>, auto?: { ms: number; value: T }): Promise<T> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (node: HTMLElement, value: T) => {
      if (done) return;
      done = true;
      node.classList.add('chosen');
      options.forEach(([b]) => b.setAttribute('disabled', ''));
      ctx.sfx('tap');
      resolve(value);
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
// Round: how well do you know me?

export async function quiz(ui: Ui, ctx: GameContext, round: number): Promise<void> {
  const { t, config } = ctx;
  if (!config.quiz.length) return;
  await ui.roundBanner(round, t('rQuiz'));
  ctx.answers.quiz = [];
  for (let i = 0; i < config.quiz.length; i++) {
    const item = config.quiz[i];
    const options = shuffle([{ text: item.right, pick: 0 }, ...item.wrong.map((w, j) => ({ text: w, pick: j + 1 }))]);
    const buttons = options.map((o) => [button('px-btn secondary quiz-option', o.text), o.pick] as [HTMLElement, number]);
    const note = el('p', 'quiz-note');
    ui.show(
      el(
        'div',
        'screen quiz-round',
        el('div', 'card quiz-card', el('p', 'card-kicker', t('quizN', { n: i + 1, total: config.quiz.length })), el('h2', 'quiz-q', item.q)),
        el('div', 'quiz-options', ...buttons.map(([b]) => b)),
        note,
      ),
    );
    ui.quiet();
    // Autoplay gets one wrong, for the drama.
    const autoPick = i === config.quiz.length - 1 && config.quiz.length > 1 ? 1 : 0;
    const pick = await pickOnce(ctx, buttons, { ms: 1700, value: autoPick });
    ctx.answers.quiz.push({ pick });
    const right = buttons.find(([, p]) => p === 0)![0];
    right.classList.add('right');
    if (pick === 0) {
      ctx.sfx('memory');
      ui.fx.confetti(30, ui.fx.at(right));
      void ui.stamp(t('correct'), 'good', 900);
      await ui.say(t.line('hQuizRight'), 'happy', 1900);
    } else {
      buttons.find(([, p]) => p === pick)![0].classList.add('wrong');
      ctx.sfx('fall');
      note.textContent = t('rightWas', { right: item.right });
      ui.updateMeter();
      void ui.stamp(t('wrong'), 'bad', 900);
      await ui.say(t.line('hQuizWrong'), 'shock', 2300);
    }
  }
  ctx.progress();
}

// ---------------------------------------------------------------------------
// Round: lie detector

export async function lieDetector(ui: Ui, ctx: GameContext, round: number): Promise<void> {
  const { t, config } = ctx;
  if (!config.confess.length) return;
  await ui.roundBanner(round, t('rLie'));
  ctx.answers.lie = [];

  const trace = el('canvas', 'lie-trace');
  trace.width = 120;
  trace.height = 40;
  const g = trace.getContext('2d')!;
  let amp = 2;
  let x = 0;
  let prev = 20;
  let raf = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => {
    if (!ctx.alive) return;
    for (let s = 0; s < 2; s++) {
      g.fillStyle = '#0f2a1c';
      g.fillRect((x + 1) % 120, 0, 4, 40);
      const y = Math.round(20 + (Math.random() - 0.5) * 2 * amp + Math.sin(x / 5) * amp * 0.4);
      g.fillStyle = '#5dff8f';
      g.fillRect(x, Math.min(prev, y), 1, Math.abs(y - prev) + 1);
      prev = y;
      x = (x + 1) % 120;
    }
    raf = requestAnimationFrame(draw);
  };
  g.fillStyle = '#0f2a1c';
  g.fillRect(0, 0, 120, 40);
  if (!reduced) raf = requestAnimationFrame(draw);
  ctx.abort.signal.addEventListener('abort', () => cancelAnimationFrame(raf));

  const lights = el('div', 'lie-lights', el('i'), el('i'), el('i'));
  const machine = el('div', 'lie-machine', el('div', 'lie-screen', trace), lights);

  for (let i = 0; i < config.confess.length; i++) {
    const yes = button('px-btn lie-yes', t('yes'));
    const no = button('px-btn secondary lie-no', t('no'));
    const status = el('p', 'lie-status', t('lieInstr'));
    ui.show(
      el(
        'div',
        'screen lie-round',
        machine,
        el('div', 'card lie-card', el('p', 'card-kicker', `${i + 1}/${config.confess.length}`), el('h2', 'lie-q', config.confess[i])),
        status,
        el('div', 'lie-actions', yes, no),
      ),
    );
    ui.quiet();
    machine.classList.remove('alarm', 'clear');
    amp = 2;
    const said = await pickOnce(
      ctx,
      [
        [yes, true],
        [no, false],
      ],
      { ms: 1600, value: i !== 1 },
    );
    // Analyse.
    status.textContent = t('analyzing');
    status.classList.add('blink');
    amp = 14;
    lights.classList.add('busy');
    for (let k = 0; k < 10; k++) {
      ctx.sfx('tap');
      await ctx.wait(140);
    }
    amp = 2;
    lights.classList.remove('busy');
    status.classList.remove('blink');
    // The pixel machine is a joke: a NO is sometimes "a lie". Autoplay flags the second one.
    const flag = !said && (ctx.auto ? i === 1 : Math.random() < 0.35);
    ctx.answers.lie.push({ yes: said, flag });
    if (flag) {
      machine.classList.add('alarm');
      status.textContent = t('lie');
      ui.updateMeter();
      await ui.stamp(t('lie'), 'bad', 1400);
      await ui.say(t.line('hLieFlag'), 'shock', 2000);
    } else {
      machine.classList.add('clear');
      status.textContent = t('truth');
      void ui.stamp(t('truth'), 'good', 1100);
      await ui.say(said ? t.line('hLieYes') : t.line('hLieTruth'), said ? 'happy' : 'neutral', 2100);
    }
  }
  ctx.progress();
}

// ---------------------------------------------------------------------------
// Round: would you still love me if...

export async function stillLove(ui: Ui, ctx: GameContext, round: number): Promise<void> {
  const { t, config } = ctx;
  if (!config.still.length) return;
  await ui.roundBanner(round, t('rStill'));
  ctx.answers.still = [];
  for (let i = 0; i < config.still.length; i++) {
    const end = config.still[i];
    const yes = button('px-btn still-yes', t('yes'), ' ', ui.heartImg());
    const no = button('px-btn secondary still-no', t('no'));
    const emoji = el('div', 'still-emoji', emojiFor(end, '💭'));
    ui.show(
      el(
        'div',
        'screen still-round',
        el('p', 'tot-count', `${i + 1}/${config.still.length}`),
        el('div', 'card still-card', emoji, el('h2', 'still-q', t('stillQ', { x: end }))),
        el('div', 'still-actions', no, yes),
      ),
    );
    replay(emoji, 'wobble');
    ui.quiet();
    const said = await pickOnce(
      ctx,
      [
        [yes, true],
        [no, false],
      ],
      { ms: 1300, value: true },
    );
    ctx.answers.still.push({ yes: said });
    if (said) {
      ui.fx.hearts(16, ui.fx.at(yes));
      ctx.sfx('heart');
      await ui.say(t.line('hStillYes'), 'happy', 1600);
    } else {
      ui.updateMeter();
      await ui.say(t.line('hStillNo'), 'shock', 2000);
    }
  }
  ctx.progress();
}
