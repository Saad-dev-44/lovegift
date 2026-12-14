// Shared state for one play-through: the buyer's config, theme, strings,
// audio and the DOM overlay. Phaser scenes reach it through the game registry.

import type Phaser from 'phaser';
import { memorySlots, type GameConfig } from '../shared/config';
import { fill, makeT, pick, type Translator } from '../shared/i18n';
import { getTheme, type Gendered, type Theme, type ThemeText } from '../shared/themes';
import { Chiptune, type SfxName } from './audio/chiptune';
import { SONGS, type SongName } from './audio/songs';
import type { Overlay } from './ui/overlay';

export type StartAt = 'title' | 'level1' | 'level2' | 'level3' | 'ending';

export interface GameOptions {
  /** Free preview: only level 1, then the paywall screen. */
  preview?: boolean;
  /** The game plays itself (record mode and automated tests). */
  autoplay?: boolean;
  /** Skip straight to a level (handy while testing). */
  startAt?: StartAt;
  renderer?: 'auto' | 'canvas';
  /** Called once when the recipient taps "start" (the game was opened). */
  onStart?: () => void;
  /** Called when the recipient presses YES. */
  onAnswer?: (info: { noAttempts: number }) => void;
  /** Called when the free preview ends (after level 1). */
  onPreviewEnd?: () => void;
  /** Where "make one for someone" links to. */
  makeYoursUrl?: string;
}

export interface MemoryRef {
  text: string;
  n: number;
  total: number;
}

export class GameContext {
  readonly theme: Theme;
  readonly text: ThemeText;
  readonly t: Translator;
  readonly audio = new Chiptune();
  readonly slots: number[];
  ui!: Overlay;
  game!: Phaser.Game;
  noAttempts = 0;
  started = false;

  constructor(
    readonly config: GameConfig,
    readonly opts: GameOptions,
  ) {
    this.theme = getTheme(config.theme);
    this.text = this.theme.text[config.lang] ?? this.theme.text.en;
    this.t = makeT(config.lang, config.to.gender);
    this.slots = memorySlots(config.memories.length);
    // Safety net: if the first tap could not start audio, any later tap will.
    const resume = () => {
      if (this.started && this.audio.ctx && this.audio.ctx.state !== 'running' && !document.hidden) void this.audio.ctx.resume();
    };
    window.addEventListener('pointerup', resume, { passive: true });
    window.addEventListener('keydown', resume);
  }

  /** Text addressed to the recipient, from a theme string. */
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

  /** The memory carried by heart `heartIndex` of level `level` (0-based), if any. */
  memoryFor(level: number, heartIndex: number): MemoryRef | null {
    const global = level * 5 + heartIndex;
    const k = this.slots.indexOf(global);
    if (k < 0) return null;
    return { text: this.config.memories[k], n: k + 1, total: this.config.memories.length };
  }

  isMemoryHeart(level: number, heartIndex: number): boolean {
    return this.slots.includes(level * 5 + heartIndex);
  }

  music(name: SongName, onEnd?: () => void): void {
    this.audio.play(name, SONGS[name], onEnd);
  }

  sfx(name: SfxName): void {
    this.audio.sfx(name);
  }
}

export function getCtx(scene: Phaser.Scene): GameContext {
  return scene.registry.get('ctx') as GameContext;
}
