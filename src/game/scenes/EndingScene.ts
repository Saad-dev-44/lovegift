import Phaser from 'phaser';
import { groundCanvas } from '../art/world';
import { BASE_Y, GROUND_DEPTH, VIEW_W } from '../constants';
import { getCtx } from '../context';
import { buildBackdrop, ensure } from './backdrop';
import { delay, everyFrame, hexColor, onResize } from './util';

/** The big question, then fireworks, the inside joke and the credits. */
export class EndingScene extends Phaser.Scene {
  constructor() {
    super('ending');
  }

  create(): void {
    const ctx = getCtx(this);
    const { theme } = ctx;
    const look = theme.ending;
    const backdrop = buildBackdrop(this, look, 'end', 77);
    const cam = this.cameras.main;

    const segs = [{ x: 0, w: VIEW_W, h: 0 }];
    const groundKey = ensure(this, 'ground:end', () => groundCanvas(look, segs, VIEW_W, GROUND_DEPTH, 9));
    const top0 = this.textures.get(groundKey).getSourceImage().height - GROUND_DEPTH;
    this.add.image(0, BASE_Y - top0, groundKey).setOrigin(0, 0).setDepth(20);
    const cx = VIEW_W / 2;
    this.add.image(cx - 62, BASE_Y + 1, 'tulip0').setOrigin(0.5, 1).setDepth(22);
    this.add.image(cx - 50, BASE_Y + 1, 'tulip1').setOrigin(0.5, 1).setDepth(22);
    this.add.image(cx + 58, BASE_Y + 1, 'rose').setOrigin(0.5, 1).setDepth(22);
    this.add.image(cx + 74, BASE_Y + 2, 'lampLit').setOrigin(0.5, 1).setDepth(19);
    this.add.image(cx + 74, BASE_Y - 31, 'glow').setDepth(18).setScale(1.6).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a);

    const from = this.add.sprite(cx - 15, BASE_Y, 'char-from').setOrigin(0.5, 1).setDepth(40).play('from-idle');
    const to = this.add.sprite(cx + 15, BASE_Y, 'char-to').setOrigin(0.5, 1).setDepth(40).setFlipX(true).play('to-idle');
    to.anims.setProgress(0.5);
    const heart = this.add.image(cx, BASE_Y - 46, 'heartHuge').setDepth(41).setScale(0.55);
    this.tweens.add({ targets: heart, scale: 0.65, y: BASE_Y - 49, duration: 560, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const c = theme.colors;
    const sparks = this.add
      .particles(0, 0, 'p-px3', {
        speed: { min: 35, max: 105 },
        lifespan: { min: 900, max: 1400 },
        gravityY: 55,
        alpha: { start: 1, end: 0 },
        scale: { start: 1, end: 0.4 },
        emitting: false,
      })
      .setDepth(30);
    const heartsFx = this.add
      .particles(0, 0, 'p-heart', {
        speed: { min: 30, max: 80 },
        lifespan: 1300,
        gravityY: 40,
        alpha: { start: 1, end: 0 },
        tint: [hexColor(c.heart), hexColor(c.heartLight), 0xffffff],
        emitting: false,
      })
      .setDepth(31);
    const rain = this.add
      .particles(0, 0, 'p-heart', {
        x: { min: 0, max: VIEW_W },
        y: -10,
        speedY: { min: 18, max: 40 },
        speedX: { min: -8, max: 8 },
        lifespan: 9000,
        frequency: 180,
        tint: [hexColor(c.heart), hexColor(c.heartLight), 0xffffff, hexColor(c.gold)],
        emitting: false,
      })
      .setDepth(29);

    // Zoomed in on the couple; the question panel sits above them.
    const ZOOM = 1.45;
    const LIFT = 0.23;
    const layout = (h: number) => {
      backdrop.layout(h, h / 2 + (h * LIFT) / ZOOM);
      cam.setZoom(ZOOM);
      cam.centerOn(cx, BASE_Y - (h * LIFT) / ZOOM);
      rain.setPosition(0, cam.worldView.y || BASE_Y - h);
    };
    onResize(this, layout);
    layout(this.scale.height);
    everyFrame(this, (time) => backdrop.update(0, time));
    cam.fadeIn(800, 20, 14, 54);

    const firework = () => {
      const view = cam.worldView;
      const x = view.x + 14 + Math.random() * (view.width - 28);
      const y = view.y + 16 + Math.random() * view.height * 0.4;
      const color = Phaser.Utils.Array.GetRandom(c.confetti.map(hexColor));
      const rocket = this.add.image(x + (Math.random() - 0.5) * 24, view.bottom, 'p-px').setTint(color).setDepth(30);
      ctx.sfx('firework');
      this.tweens.add({
        targets: rocket,
        x,
        y,
        duration: 650,
        ease: 'Quad.easeOut',
        onComplete: () => {
          rocket.destroy();
          sparks.setParticleTint(color);
          sparks.explode(34, x, y);
          if (Math.random() < 0.45) heartsFx.explode(10, x, y);
        },
      });
    };

    const run = async () => {
      if (ctx.audio.ctx) ctx.music('question');
      await delay(this, 900);
      await ctx.ui.question(!!ctx.opts.autoplay);
      ctx.opts.onAnswer?.({ noAttempts: ctx.noAttempts });
      ctx.music('win', () => ctx.music('celebrate'));
      cam.flash(260, 255, 255, 255);
      cam.shake(220, 0.006);
      from.play('from-cheer');
      to.play('to-cheer');
      this.tweens.killTweensOf(heart);
      this.tweens.add({ targets: heart, scale: 1, duration: 420, ease: 'Back.easeOut' });
      this.tweens.add({ targets: heart, y: BASE_Y - 52, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: [from, to], y: BASE_Y - 8, duration: 200, yoyo: true, repeat: -1, repeatDelay: 380, ease: 'Quad.easeOut' });
      heartsFx.explode(30, cx, BASE_Y - 46);
      rain.setPosition(0, cam.worldView.y - 8);
      rain.start();
      firework();
      this.time.addEvent({ delay: 650, loop: true, callback: () => (Math.random() < 0.8 ? firework() : undefined) });
      await ctx.ui.yay();
      await ctx.ui.joke(!!ctx.opts.autoplay);
      ctx.ui.finale(() => {
        ctx.ui.clear();
        ctx.noAttempts = 0;
        this.scene.start('level', { level: 0 });
      });
    };
    void run();
  }
}
