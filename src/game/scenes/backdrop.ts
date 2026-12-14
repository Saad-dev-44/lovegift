// The parallax background shared by every scene: sky gradient, sun or moon,
// stars, far layer, clouds, near layer and drifting hearts / fireflies.

import Phaser from 'phaser';
import type { SceneLook } from '../../shared/themes';
import { cloudHeart, cloudPuffy, farLayer, glow, LAYER_W, moon, nearLayer, particleHeart, particleSquare, sky, star, sun } from '../art/world';
import { hexToInt, rng } from '../art/pixels';
import { groundPad, VIEW_W } from '../constants';

export interface Backdrop {
  /**
   * Re-position everything for a new screen height. `baseScreenY` is where the
   * base ground line sits on screen, measured as if the camera were not zoomed.
   */
  layout(viewH: number, baseScreenY?: number): void;
  /** Call every frame with the camera's scrollX. */
  update(scrollX: number, time: number): void;
}

function ensure(scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement): string {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make());
  return key;
}

export function buildBackdrop(scene: Phaser.Scene, look: SceneLook, id: string, seed: number): Backdrop {
  const add = scene.add;
  const R = rng(seed);

  const farKey = ensure(scene, `far:${id}`, () => farLayer(look, seed));
  const nearKey = ensure(scene, `near:${id}`, () => nearLayer(look, seed + 1));
  const puffKey = ensure(scene, `cloud:${id}`, () => cloudPuffy(look));
  const heartCloudKey = ensure(scene, `cloudh:${id}`, () => cloudHeart(look));
  ensure(scene, 'p-heart', particleHeart);
  ensure(scene, 'p-px', () => particleSquare(2));
  ensure(scene, 'star-s', () => star(false));
  ensure(scene, 'star-b', () => star(true));

  let skyImg: Phaser.GameObjects.Image | null = null;
  let orb: Phaser.GameObjects.Image | null = null;
  if (look.sun) orb = add.image(0, 0, ensure(scene, `sun:${id}`, () => sun(look))).setScrollFactor(0).setDepth(1);
  if (look.moon) orb = add.image(0, 0, ensure(scene, 'moon', moon)).setScrollFactor(0).setDepth(1);

  const stars: Array<{ img: Phaser.GameObjects.Image; fx: number; fy: number }> = [];
  if (look.stars) {
    for (let i = 0; i < 46; i++) {
      const big = R() < 0.18;
      const img = add.image(0, 0, big ? 'star-b' : 'star-s').setScrollFactor(0).setDepth(2);
      img.setAlpha(0.5 + R() * 0.5);
      if (R() < 0.5)
        scene.tweens.add({ targets: img, alpha: 0.15, duration: 700 + R() * 1600, yoyo: true, repeat: -1, delay: R() * 2000 });
      stars.push({ img, fx: R(), fy: R() * 0.62 });
    }
  }

  const far = add.tileSprite(0, 0, VIEW_W, 120, farKey).setOrigin(0, 0).setScrollFactor(0).setDepth(3);
  const near = add.tileSprite(0, 0, VIEW_W, 60, nearKey).setOrigin(0, 0).setScrollFactor(0).setDepth(5);

  const clouds: Array<{ img: Phaser.GameObjects.Image; x: number; fy: number; speed: number; par: number }> = [];
  if (look.clouds.kind !== 'none') {
    for (let i = 0; i < 5; i++) {
      const heart = look.clouds.kind === 'hearts' || (look.clouds.kind === 'mixed' && i % 3 === 1);
      const img = add.image(0, 0, heart ? heartCloudKey : puffKey).setScrollFactor(0).setDepth(4).setOrigin(0.5);
      img.setAlpha(look.stars ? 0.55 : 0.95);
      clouds.push({ img, x: R() * (VIEW_W + 80), fy: 0.08 + R() * 0.38, speed: 2 + R() * 4, par: 0.1 + R() * 0.12 });
    }
  }

  // Drifting hearts (day) or fireflies (night).
  const floaters = add
    .particles(0, 0, look.floaters.kind === 'hearts' ? 'p-heart' : 'p-px', {
      emitZone: {
        type: 'random',
        source: new Phaser.Geom.Rectangle(0, 0, VIEW_W, look.floaters.kind === 'hearts' ? 8 : 80),
        quantity: 1,
      } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: look.floaters.kind === 'hearts' ? 14000 : 4200,
      speedY: look.floaters.kind === 'hearts' ? { min: -9, max: -4 } : { min: -6, max: 6 },
      speedX: look.floaters.kind === 'hearts' ? { min: -3, max: 3 } : { min: -6, max: 6 },
      alpha: look.floaters.kind === 'hearts' ? { start: 0.55, end: 0 } : { start: 1, end: 0 },
      scale: look.floaters.kind === 'hearts' ? { min: 0.6, max: 1 } : 1,
      tint: hexToInt(look.floaters.color),
      frequency: look.floaters.kind === 'hearts' ? 1300 : 420,
      blendMode: look.floaters.kind === 'hearts' ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD,
    })
    .setScrollFactor(0)
    .setDepth(6);

  let baseScreenY = 0;

  const backdrop: Backdrop = {
    layout(h: number, base?: number) {
      baseScreenY = Math.round(base ?? h - groundPad(h));
      const key = `sky:${id}:${h}`;
      ensure(scene, key, () => sky(look, VIEW_W, h));
      if (skyImg) skyImg.setTexture(key);
      else skyImg = add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      if (orb) orb.setPosition(look.sun ? VIEW_W * 0.68 : VIEW_W * 0.74, look.sun ? baseScreenY - 74 : h * 0.17);
      for (const s of stars) s.img.setPosition(Math.round(s.fx * VIEW_W), Math.round(s.fy * baseScreenY));
      far.setPosition(0, baseScreenY - 120 + 22);
      near.setPosition(0, baseScreenY - 60 + 14);
      floaters.setPosition(0, look.floaters.kind === 'hearts' ? baseScreenY : baseScreenY - 90);
    },
    update(scrollX: number, time: number) {
      far.tilePositionX = Math.round(scrollX * 0.15);
      near.tilePositionX = Math.round(scrollX * 0.4);
      if (orb) orb.x = Math.round((look.sun ? VIEW_W * 0.68 : VIEW_W * 0.74) - scrollX * 0.01);
      const span = VIEW_W + 80;
      for (const c of clouds) {
        const x = (((c.x - scrollX * c.par - (time / 1000) * c.speed) % span) + span) % span - 40;
        c.img.setPosition(Math.round(x), Math.round(c.fy * baseScreenY));
      }
    },
  };
  return backdrop;
}

export function glowTexture(scene: Phaser.Scene): string {
  return ensure(scene, 'glow', () => glow(32));
}

export { ensure, LAYER_W };
