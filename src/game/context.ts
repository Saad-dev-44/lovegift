// Shared state for one play-through of a Loyalty Test: the buyer's config,
// theme, strings, audio, the answers so far and a kill switch that stops every
// timer and listener when the game is destroyed (the builder restarts it).

import type { Answers } from '../shared/answers';
import { scoreOf } from '../shared/answers';
import type { GameConfig } from '../shared/config';
import { fill, makeT, pick, type Translator } from '../shared/i18n';
import { getTheme, type Gendered, type Theme, type ThemeText } from '../shared/themes';
import { sharedAudio, type SfxName } from './audio/chiptune';
import { SONGS, type SongName } from './audio/songs';

export type Stage = 'title' | 'phone' | 'tot' | 'quiz' | 'lie' | 'still' | 'verdict' | 'question';

export interface GameOptions {
  /** Free preview: the title and round 1 only, then the paywall card. */
  preview?: boolean;
  /** The game plays itself (record mode, the landing page demo, tests). */
  autoplay?: boolean;
  /** Skip straight to a part of the test (handy while testing). */
  startAt?: Stage;
  /** Called once when the player starts the test (the game was opened). */
  onStart?: () => void;
  /** Called after every round with all the answers so far. */
  onProgress?: (answers: Answers) => void;
  /** Called when the player presses YES to the big question. */
  onAnswer?: (info: { noAttempts: number }) => void;
  /** Called when the free preview ends. */
  onPreviewEnd?: () => void;
  /** Where "make one for someone" links to. */
  makeYoursUrl?: string;
  /** For the real player: "Test {from} back" links here. */
  replyUrl?: string;
  /** Tell the player their answers reached the buyer. */
  answerShared?: boolean;
  /** Hide the sound button (record mode). */
  hideMute?: boolean;
  /** Inside another page (the builder): keys only count while the game has focus. */
  embedded?: boolean;
  /** Record mode: autoplay, but the title waits for one real click (so audio can start). */
  record?: boolean;
  /** What the card at the end of the free preview says and offers. */
  previewEnd?: PreviewEndContent;
}

export interface PreviewEndContent {
  title: string;
  text: string;
  actions: Array<{ label: string; href?: string; onClick?: () => void; primary?: boolean }>;
}

export class GameContext {
  readonly theme: Theme;
  readonly text: ThemeText;
  readonly t: Translator;
  readonly audio = sharedAudio();
  readonly abort = new AbortController();
  answers: Answers = {};
  noAttempts = 0;
  started = false;
  private timers = new Set<number>();

  constructor(
    readonly config: GameConfig,
    readonly opts: GameOptions,
  ) {
    this.theme = getTheme(config.theme);
    this.text = this.theme.text[config.lang] ?? this.theme.text.en;
    this.t = makeT(config.lang, config.to.gender);
    // Safety net: if the first tap could not start audio, any later tap will.
    const resume = () => {
      if (this.started && this.audio.ctx && this.audio.ctx.state !== 'running' && !document.hidden) void this.audio.ctx.resume();
    };
    this.on(window, 'pointerup', resume, { passive: true });
    this.on(window, 'keydown', resume);
  }

  get alive(): boolean {
    return !this.abort.signal.aborted;
  }

  get auto(): boolean {
    return !!this.opts.autoplay;
  }

  get score(): number {
    return scoreOf(this.config, this.answers);
  }

  /** Resolves after `ms`; never resolves once the game is destroyed. */
  wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      if (!this.alive) return;
      const id = window.setTimeout(() => {
        this.timers.delete(id);
        if (this.alive) resolve();
      }, ms);
      this.timers.add(id);
    });
  }

  /** setTimeout that is cleared when the game is destroyed. */
  later(ms: number, fn: () => void): number {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (this.alive) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  cancel(id: number): void {
    window.clearTimeout(id);
    this.timers.delete(id);
  }

  /** addEventListener that is removed when the game is destroyed. */
  on(target: EventTarget, type: string, fn: (e: Event) => void, opts: AddEventListenerOptions = {}): void {
    target.addEventListener(type, fn, { ...opts, signal: this.abort.signal });
  }

  destroy(): void {
    this.abort.abort();
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
    this.audio.stop();
  }

  /** Text addressed to the player, from a theme string. */
  say(value: Gendered, vars: Record<string, string | number> = {}): string {
    return fill(pick(value, this.config.to.gender), vars);
  }

  question(): string {
    return this.config.question || this.say(this.text.defaultQuestion);
  }

  noLabel(i: number): string {
    const labels = this.text.noLabels;
    return this.say(labels[Math.min(i, labels.length - 1)]);
  }

  progress(): void {
    this.opts.onProgress?.(structuredClone(this.answers));
  }

  music(name: SongName, onEnd?: () => void): void {
    this.audio.play(name, SONGS[name], onEnd);
  }

  sfx(name: SfxName): void {
    this.audio.sfx(name);
  }

  vibrate(pattern: number | number[]): void {
    // Browsers refuse (and log an error) until the player has tapped once.
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (this.audio.muted || this.auto || (ua && !ua.hasBeenActive)) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* not supported */
    }
  }
}
