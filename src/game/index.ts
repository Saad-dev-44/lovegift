// Boots one Loyalty Test inside a #stage element that contains #game (where
// the effects canvas goes) and #ui (the screens). Plain DOM + one canvas: no
// game engine, so it loads fast on any phone.

import type { GameConfig } from '../shared/config';
import { totCards } from '../shared/answers';
import { GameContext, type GameOptions, type Stage } from './context';
import { bigQuestion, celebrate, finale, previewEnd, verdict } from './finale';
import { Fx } from './fx';
import { oath, phoneCheck, thisOrThat, titleScreen } from './rounds';
import { lieDetector, quiz, stillLove } from './rounds2';
import { Ui } from './ui';

export type { GameOptions, PreviewEndContent, Stage } from './context';

export interface GameHandle {
  ctx: GameContext;
  destroy(): void;
}

const ORDER: Stage[] = ['title', 'phone', 'tot', 'quiz', 'lie', 'still', 'verdict', 'question'];

export function startGame(stage: HTMLElement, config: GameConfig, opts: GameOptions = {}): GameHandle {
  const gameEl = stage.querySelector<HTMLElement>('#game')!;
  const uiEl = stage.querySelector<HTMLElement>('#ui')!;
  let ctx = new GameContext(config, opts);
  if (opts.embedded && stage.tabIndex < 0) stage.tabIndex = 0;
  stage.classList.add('lt-stage');

  const measure = () => {
    const r = stage.getBoundingClientRect();
    // 1% of the stage width: the CSS sizes everything from it.
    stage.style.setProperty('--u', `${(r.width / 100).toFixed(3)}px`);
  };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(stage);

  const c = ctx.theme.colors;
  const sky = ctx.theme.title.sky;
  for (const [k, v] of Object.entries({
    '--c-primary': c.primary,
    '--c-primary-dark': c.primaryDark,
    '--c-accent': c.accent,
    '--c-card': c.card,
    '--c-ink': c.ink,
    '--c-heart': c.heart,
    '--c-gold': c.gold,
    '--sky-top': sky[0],
    '--sky-mid': sky[Math.floor(sky.length / 2)],
    '--sky-bottom': sky[sky.length - 1],
  }))
    stage.style.setProperty(k, v);

  const run = async (from: Stage) => {
    uiEl.replaceChildren();
    gameEl.replaceChildren();
    const fx = new Fx(gameEl, ctx);
    const ui = new Ui(uiEl, ctx, fx);
    const at = (s: Stage) => ORDER.indexOf(s) >= ORDER.indexOf(from);

    // Rounds in play, for the "2/5" counter.
    const rounds: Stage[] = ['phone'];
    if (totCards(config).length) rounds.push('tot');
    if (config.quiz.length) rounds.push('quiz');
    if (config.confess.length) rounds.push('lie');
    if (config.still.length) rounds.push('still');
    const n = (s: Stage) => rounds.indexOf(s) + 1;
    const enter = (s: Stage) => {
      ui.setRound(n(s), rounds.length);
      ui.showHud();
    };

    if (at('title')) {
      await titleScreen(ui, ctx);
      await oath(ui, ctx);
    } else {
      ctx.started = true;
      ctx.audio.unlock();
      ctx.music('test');
    }
    if (at('phone')) {
      enter('phone');
      ui.updateMeter();
      await phoneCheck(ui, ctx, 1);
    }
    if (opts.preview) {
      await ctx.wait(400);
      ui.hideHud();
      previewEnd(ui, ctx);
      return;
    }
    if (at('tot') && rounds.includes('tot')) {
      enter('tot');
      await thisOrThat(ui, ctx, n('tot'));
    }
    if (at('quiz') && rounds.includes('quiz')) {
      enter('quiz');
      await quiz(ui, ctx, n('quiz'));
    }
    if (at('lie') && rounds.includes('lie')) {
      enter('lie');
      await lieDetector(ui, ctx, n('lie'));
    }
    if (at('still') && rounds.includes('still')) {
      enter('still');
      await stillLove(ui, ctx, n('still'));
    }
    if (at('verdict')) await verdict(ui, ctx);
    await bigQuestion(ui, ctx);
    await celebrate(ui, ctx);
    await finale(ui, ctx, () => {
      // Play again from the top, with fresh answers.
      ctx.destroy();
      ctx = new GameContext(config, { ...opts, autoplay: false, startAt: 'title' });
      handle.ctx = ctx;
      void run('title');
    });
  };

  const handle: GameHandle = {
    ctx,
    destroy() {
      ro.disconnect();
      ctx.destroy();
      uiEl.replaceChildren();
      gameEl.replaceChildren();
    },
  };
  void run(opts.startAt ?? 'title');
  return handle;
}
