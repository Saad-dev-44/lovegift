import Phaser from 'phaser';
import { groundCanvas } from '../art/world';
import { BASE_Y, GROUND_DEPTH, VIEW_W } from '../constants';
import { getCtx } from '../context';
import { buildBackdrop, ensure } from './backdrop';
import { everyFrame, onResize } from './util';

/** Start screen: the couple on a little hill, waiting for the first tap. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create(): void {
    const ctx = getCtx(this);
    const look = ctx.theme.title;
    const backdrop = buildBackdrop(this, look, 'title', 11);
    const cam = this.cameras.main;

    const segs = [{ x: 0, w: VIEW_W, h: 0 }];
    const groundKey = ensure(this, 'ground:title', () => groundCanvas(look, segs, VIEW_W, GROUND_DEPTH, 3));
    const top0 = this.textures.get(groundKey).getSourceImage().height - GROUND_DEPTH;
    this.add.image(0, BASE_Y - top0, groundKey).setOrigin(0, 0).setDepth(20);

    const cx = VIEW_W / 2;
    const from = this.add.sprite(cx - 19, BASE_Y, 'char-from').setOrigin(0.5, 1).setDepth(40).play('from-idle');
    const to = this.add.sprite(cx + 19, BASE_Y, 'char-to').setOrigin(0.5, 1).setDepth(40).setFlipX(true).play('to-idle');
    to.anims.setProgress(0.4);
    this.add.image(cx - 58, BASE_Y, 'tulip0').setOrigin(0.5, 1).setDepth(22);
    this.add.image(cx + 60, BASE_Y, 'rose').setOrigin(0.5, 1).setDepth(22);
    this.add.image(cx + 76, BASE_Y, 'tulip1').setOrigin(0.5, 1).setDepth(22);
    const heart = this.add.image(cx, BASE_Y - 44, 'heartBig').setDepth(41);
    this.tweens.add({ targets: heart, y: BASE_Y - 48, scale: 1.12, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Zoomed in so the couple is big and centred under the title.
    const ZOOM = 1.6;
    const LIFT = 0.21;
    const layout = (h: number) => {
      backdrop.layout(h, h / 2 + (h * LIFT) / ZOOM);
      cam.setZoom(ZOOM);
      cam.centerOn(cx, BASE_Y - (h * LIFT) / ZOOM);
    };
    onResize(this, layout);
    layout(this.scale.height);
    everyFrame(this, (time) => backdrop.update(0, time));

    void ctx.ui.showTitle(!!ctx.opts.autoplay).then(() => {
      ctx.started = true;
      ctx.opts.onStart?.();
      ctx.sfx('meet');
      from.play('from-cheer');
      to.play('to-cheer');
      this.tweens.add({ targets: heart, scale: 2, alpha: 0, duration: 500, ease: 'Back.easeIn' });
      const burst = this.add.particles(0, 0, 'p-heart', {
        speed: { min: 30, max: 90 },
        lifespan: 900,
        gravityY: 60,
        scale: { start: 1, end: 0.3 },
        tint: [0xff3e6c, 0xff9ab3, 0xffffff],
        emitting: false,
      });
      burst.setDepth(50);
      burst.explode(18, cx, BASE_Y - 44);
      this.time.delayedCall(700, () => {
        cam.fadeOut(350, 255, 240, 246);
        cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('level', { level: 0 }));
      });
    });
  }
}
