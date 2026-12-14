import Phaser from 'phaser';
import type { Look } from '../../shared/config';
import { CHAR_FRAMES, CHAR_SIZE, drawCharacterSheet } from '../art/characters';
import {
  bridgePlank,
  bubble,
  decorBalloon,
  decorBench,
  decorFence,
  decorLamp,
  decorRose,
  decorTulip,
  gate,
  glow,
  heartBig,
  heartHuge,
  heartSmall,
  particleDust,
  particleHeart,
  particleSpark,
  particleSquare,
  signStart,
} from '../art/world';
import { getCtx } from '../context';

function registerCharacter(scene: Phaser.Scene, who: 'from' | 'to', look: Look): void {
  const key = `char-${who}`;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, drawCharacterSheet(look))!;
  CHAR_FRAMES.forEach((name, i) => tex.add(name, 0, i * CHAR_SIZE, 0, CHAR_SIZE, CHAR_SIZE));
  const f = (frame: string, duration?: number) => ({ key, frame, duration });
  const anims = scene.anims;
  for (const a of ['idle', 'walk', 'jump', 'cheer', 'fall']) anims.remove(`${who}-${a}`);
  anims.create({
    key: `${who}-idle`,
    frames: [f('idle0', 520), f('idle1', 520), f('idle0', 520), f('idle1', 520), f('idle0', 380), f('blink', 130)],
    repeat: -1,
  });
  anims.create({ key: `${who}-walk`, frames: [f('walk0'), f('walk1'), f('walk2'), f('walk3')], frameRate: 10, repeat: -1 });
  anims.create({ key: `${who}-jump`, frames: [f('jump')], frameRate: 1 });
  anims.create({ key: `${who}-fall`, frames: [f('fall')], frameRate: 1 });
  anims.create({ key: `${who}-cheer`, frames: [f('cheer', 260), f('idle0', 160), f('cheer', 260), f('idle1', 160)], repeat: -1 });
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    const ctx = getCtx(this);
    const { theme } = ctx;
    registerCharacter(this, 'from', ctx.config.from.look);
    registerCharacter(this, 'to', ctx.config.to.look);

    const add = (key: string, make: () => HTMLCanvasElement) => {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, make());
    };
    add('heart', () => heartSmall(theme));
    add('heartBig', () => heartBig(theme));
    add('heartHuge', () => heartHuge(theme));
    add('glow', () => glow(32));
    add('p-heart', particleHeart);
    add('p-px', () => particleSquare(2));
    add('p-px3', () => particleSquare(3));
    add('p-spark', particleSpark);
    add('p-dust', particleDust);
    add('bubble', () => bubble(theme));
    add('gate', () => gate(theme));
    add('sign', signStart);
    add('bridge', () => bridgePlank(theme));
    add('tulip0', () => decorTulip(theme.colors.heart));
    add('tulip1', () => decorTulip('#ffffff'));
    add('tulip2', () => decorTulip('#ffb347'));
    add('rose', () => decorRose(theme));
    add('fence', decorFence);
    add('balloon0', () => decorBalloon(theme.colors.heart));
    add('balloon1', () => decorBalloon('#ffd166'));
    add('balloon2', () => decorBalloon('#b28dff'));
    add('lamp', () => decorLamp(false));
    add('lampLit', () => decorLamp(true));
    add('bench', decorBench);

    const start = ctx.opts.startAt ?? 'title';
    if (start === 'title') this.scene.start('title');
    else if (start === 'ending') this.scene.start('ending');
    else this.scene.start('level', { level: Number(start.replace('level', '')) - 1 });
  }
}
