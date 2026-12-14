import Phaser from 'phaser';
import { formatDate } from '../../shared/i18n';
import type { SceneLook } from '../../shared/themes';
import { decorBush, decorHeartTree, GROUND_HEADROOM, groundCanvas, pitClouds, platformBar } from '../art/world';
import { rng } from '../art/pixels';
import {
  AIR_JUMP_VELOCITY,
  BASE_Y,
  COYOTE_MS,
  GROUND_DEPTH,
  groundPad,
  HEART_MAGNET,
  JUMP_BUFFER_MS,
  JUMP_VELOCITY,
  PLAYER_BODY,
  VIEW_W,
  WALK_SPEED,
} from '../constants';
import { getCtx, type GameContext } from '../context';
import { LEVELS, type LevelDef } from '../levels';
import { buildBackdrop, ensure, type Backdrop } from './backdrop';
import { delay, hexColor, onResize } from './util';

interface Heart {
  index: number;
  x: number;
  y: number;
  memory: boolean;
  sprite: Phaser.GameObjects.Image;
  glow?: Phaser.GameObjects.Image;
  collected: boolean;
  flying: boolean;
}

interface Gap {
  start: number;
  end: number;
  fromH: number;
  fromX: number;
  falls: number;
  bridged: boolean;
}

type State = 'intro' | 'play' | 'card' | 'respawn' | 'rescue' | 'done' | 'meet';

export class LevelScene extends Phaser.Scene {
  private ctx!: GameContext;
  private idx = 0;
  private def!: LevelDef;
  private look!: SceneLook;
  private backdrop!: Backdrop;
  private player!: Phaser.GameObjects.Zone;
  private pbody!: Phaser.Physics.Arcade.Body;
  private sprite!: Phaser.GameObjects.Sprite;
  private partner: Phaser.GameObjects.Sprite | null = null;
  private partnerBubble: Phaser.GameObjects.Image | null = null;
  private hearts: Heart[] = [];
  private gaps: Gap[] = [];
  private state: State = 'intro';
  private collected = 0;
  private jumpAt = -1;
  private lastGrounded = 0;
  private airJumps = 1;
  private wasGrounded = true;
  private prevVy = 0;
  private stuckMs = 0;
  private stuckHint = false;
  private jumpedOnce = false;
  private autoPlan: number[] = [];
  private autoIdx = 0;
  private camX = 0;
  private syncSprite = true;
  private fx!: {
    hearts: Phaser.GameObjects.Particles.ParticleEmitter;
    sparks: Phaser.GameObjects.Particles.ParticleEmitter;
    dust: Phaser.GameObjects.Particles.ParticleEmitter;
    confetti: Phaser.GameObjects.Particles.ParticleEmitter;
  };

  constructor() {
    super('level');
  }

  init(data: { level?: number }): void {
    this.idx = Math.max(0, Math.min(2, data.level ?? 0));
    this.hearts = [];
    this.gaps = [];
    this.state = 'intro';
    this.collected = 0;
    this.jumpAt = -1;
    this.lastGrounded = 0;
    this.airJumps = 1;
    this.wasGrounded = true;
    this.prevVy = 0;
    this.stuckMs = 0;
    this.stuckHint = false;
    this.jumpedOnce = false;
    this.autoIdx = 0;
    this.camX = 0;
    this.syncSprite = true;
    this.partner = null;
    this.partnerBubble = null;
  }

  create(): void {
    const ctx = (this.ctx = getCtx(this));
    const def = (this.def = LEVELS[this.idx]);
    const look = (this.look = ctx.theme.levels[this.idx]);
    const theme = ctx.theme;

    this.backdrop = buildBackdrop(this, look, `lv${this.idx}`, 100 + this.idx * 17);

    // Soft clouds at the bottom of every gap: falling is never scary.
    const pitKey = ensure(this, `pit:${this.idx}`, () => pitClouds(look));
    this.add.tileSprite(-40, BASE_Y + 24, def.length + 80, 48, pitKey).setOrigin(0, 0).setDepth(7);
    this.add.rectangle(-40, BASE_Y + 70, def.length + 80, 120, hexColor(look.pit.color)).setOrigin(0, 0).setDepth(7);

    // Ground: one generated image for the whole level, plus invisible static bodies.
    const maxRaise = Math.max(0, ...def.ground.map((g) => g.h));
    const groundKey = ensure(this, `ground:${this.idx}`, () => groundCanvas(look, def.ground, def.length, GROUND_DEPTH, 40 + this.idx));
    this.add.image(0, BASE_Y - GROUND_HEADROOM - maxRaise, groundKey).setOrigin(0, 0).setDepth(20);

    const solids = this.physics.add.staticGroup();
    for (const g of def.ground) {
      const z = this.add.zone(g.x + g.w / 2, BASE_Y - g.h + (GROUND_DEPTH + g.h) / 2, g.w, GROUND_DEPTH + g.h);
      solids.add(z);
    }
    const oneWay = this.physics.add.staticGroup();
    def.platforms.forEach((p, i) => {
      const key = ensure(this, `plat:${this.idx}:${i}`, () => platformBar(look, p.w));
      this.add.image(p.x - 1, BASE_Y - p.h - 1, key).setOrigin(0, 0).setDepth(21);
      const z = this.add.zone(p.x + p.w / 2, BASE_Y - p.h + 3, p.w, 6);
      oneWay.add(z);
      const body = z.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
    });

    // Gaps between ground segments.
    const segs = [...def.ground].sort((a, b) => a.x - b.x);
    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i];
      const b = segs[i + 1];
      if (b.x > a.x + a.w) this.gaps.push({ start: a.x + a.w, end: b.x, fromH: a.h, fromX: a.x, falls: 0, bridged: false });
    }

    this.placeDecor();

    // Start sign and goal.
    this.add.image(16, BASE_Y + 2, 'sign').setOrigin(0.5, 1).setDepth(19);
    if (this.idx < 2) {
      this.add.image(def.goal, BASE_Y + 2, 'gate').setOrigin(0.5, 1).setDepth(19);
    } else {
      const treeKey = ensure(this, `tree:${this.idx}`, () => decorHeartTree(theme, look));
      this.add.image(def.goal + 20, BASE_Y + 2, treeKey).setOrigin(0.5, 1).setDepth(19);
      this.add.image(def.goal - 70, BASE_Y + 2, 'lampLit').setOrigin(0.5, 1).setDepth(19);
      this.add.image(def.goal - 70, BASE_Y - 31, 'glow').setDepth(18).setScale(1.6).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a);
      this.add.image(def.goal + 52, BASE_Y + 2, 'bench').setOrigin(0.5, 1).setDepth(19);
      this.add.image(def.goal + 34, BASE_Y + 1, 'tulip0').setOrigin(0.5, 1).setDepth(22);
      this.add.image(def.goal + 72, BASE_Y + 1, 'tulip1').setOrigin(0.5, 1).setDepth(22);
      this.partner = this.add.sprite(def.goal, BASE_Y, 'char-to').setOrigin(0.5, 1).setDepth(39).setFlipX(true).play('to-idle');
      this.partnerBubble = this.add.image(def.goal, BASE_Y - 40, 'bubble').setDepth(45).setScale(0);
    }

    // Hearts.
    def.hearts.forEach((h, i) => {
      const memory = ctx.isMemoryHeart(this.idx, i);
      const y = BASE_Y - h.h;
      let glow: Phaser.GameObjects.Image | undefined;
      if (memory) {
        glow = this.add.image(h.x, y, 'glow').setDepth(29).setBlendMode(Phaser.BlendModes.ADD).setTint(hexColor(theme.colors.gold)).setAlpha(0.75);
        this.tweens.add({ targets: glow, scale: 1.45, alpha: 0.35, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      const sprite = this.add.image(h.x, y, memory ? 'heartBig' : 'heart').setDepth(30);
      this.tweens.add({ targets: sprite, y: y - 3, duration: 620 + i * 37, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.hearts.push({ index: i, x: h.x, y, memory, sprite, glow, collected: false, flying: false });
    });

    // Player: an invisible physics body with a sprite that follows it (so the
    // sprite can squash and stretch without changing the hitbox).
    this.player = this.add.zone(40, BASE_Y - PLAYER_BODY.h / 2, PLAYER_BODY.w, PLAYER_BODY.h);
    this.physics.add.existing(this.player);
    this.pbody = this.player.body as Phaser.Physics.Arcade.Body;
    this.pbody.setMaxVelocityY(520);
    this.sprite = this.add.sprite(40, BASE_Y, 'char-from').setOrigin(0.5, 1).setDepth(40).play('from-idle');
    this.physics.add.collider(this.player, solids);
    this.physics.add.collider(this.player, oneWay);

    // Particle effects.
    const c = theme.colors;
    this.fx = {
      hearts: this.add
        .particles(0, 0, 'p-heart', {
          speed: { min: 25, max: 75 },
          lifespan: 700,
          gravityY: 90,
          scale: { start: 1, end: 0.2 },
          tint: [hexColor(c.heart), hexColor(c.heartLight), 0xffffff],
          emitting: false,
        })
        .setDepth(50),
      sparks: this.add
        .particles(0, 0, 'p-spark', {
          speed: { min: 30, max: 90 },
          lifespan: 520,
          scale: { start: 1, end: 0 },
          tint: [hexColor(c.gold), 0xffffff],
          emitting: false,
        })
        .setDepth(51),
      dust: this.add
        .particles(0, 0, 'p-dust', {
          speed: { min: 8, max: 26 },
          angle: { min: 190, max: 350 },
          lifespan: 380,
          scale: { start: 1, end: 0.3 },
          alpha: { start: 0.85, end: 0 },
          emitting: false,
        })
        .setDepth(41),
      confetti: this.add
        .particles(0, 0, 'p-px3', {
          speed: { min: 70, max: 150 },
          angle: { min: 225, max: 315 },
          gravityY: 220,
          lifespan: 1700,
          rotate: { min: 0, max: 360 },
          tint: c.confetti.map(hexColor),
          emitting: false,
        })
        .setDepth(52),
    };

    // Input: tap anywhere / space / up arrow.
    this.input.on('pointerdown', () => this.requestJump());
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.requestJump();
      }
    });

    this.autoPlan = this.planAutopilot();
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this));

    onResize(this, (h) => this.layout(h));
    this.layout(this.scale.height);
    ctx.ui.showHud(this.idx);
    this.cameras.main.fadeIn(380, 255, 240, 246);
    void this.intro();
  }

  private layout(h: number): void {
    this.backdrop.layout(h);
    if (this.state !== 'meet') this.cameras.main.scrollY = BASE_Y - (h - groundPad(h));
  }

  private placeDecor(): void {
    const R = rng(500 + this.idx * 31);
    const kinds = this.look.decor;
    const theme = this.ctx.theme;
    const night = !!this.look.stars;
    for (const seg of this.def.ground) {
      let x = seg.x + 16 + R() * 26;
      while (x < seg.x + seg.w - 16) {
        const kind = kinds[Math.floor(R() * kinds.length)];
        if (x > 44 && Math.abs(x - this.def.goal) > 90) {
          const y = BASE_Y - seg.h;
          switch (kind) {
            case 'tulip':
              this.add.image(x, y + 1, `tulip${Math.floor(R() * 3)}`).setOrigin(0.5, 1).setDepth(22);
              break;
            case 'rose':
              this.add.image(x, y + 1, 'rose').setOrigin(0.5, 1).setDepth(22);
              break;
            case 'bush':
              this.add.image(x, y + 1, ensure(this, `bush:${this.idx}`, () => decorBush(this.look))).setOrigin(0.5, 1).setDepth(22);
              break;
            case 'heartTree':
              this.add.image(x, y + 2, ensure(this, `tree:${this.idx}`, () => decorHeartTree(theme, this.look))).setOrigin(0.5, 1).setDepth(19);
              break;
            case 'fence':
              this.add.image(x, y + 2, 'fence').setOrigin(0.5, 1).setDepth(19);
              break;
            case 'bench':
              this.add.image(x, y + 2, 'bench').setOrigin(0.5, 1).setDepth(19);
              break;
            case 'balloon': {
              const b = this.add.image(x, y + 2, `balloon${Math.floor(R() * 3)}`).setOrigin(0.5, 1).setDepth(19);
              this.tweens.add({ targets: b, y: y - 1, angle: 3, duration: 900 + R() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
              break;
            }
            case 'lamp': {
              this.add.image(x, y + 2, night ? 'lampLit' : 'lamp').setOrigin(0.5, 1).setDepth(19);
              if (night) {
                const g = this.add.image(x, y - 31, 'glow').setDepth(18).setScale(1.5).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a);
                this.tweens.add({ targets: g, alpha: 0.32, duration: 260 + R() * 400, yoyo: true, repeat: -1 });
              }
              break;
            }
          }
        }
        x += 34 + R() * 62;
      }
    }
  }

  /** x positions (player centre) where the autopilot jumps. */
  private planAutopilot(): number[] {
    const pts: number[] = [];
    const segs = [...this.def.ground].sort((a, b) => a.x - b.x);
    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i];
      const b = segs[i + 1];
      if (b.x > a.x + a.w) pts.push(a.x + a.w - 9);
      else if (b.h > a.h) pts.push(b.x - 24);
    }
    const plats = [...this.def.platforms].sort((a, b) => a.x - b.x);
    plats.forEach((p, i) => {
      if (p.h <= 46) pts.push(p.x - 30);
      else {
        const prev = plats[i - 1];
        if (prev && prev.h < p.h && prev.x + prev.w >= p.x - 50) pts.push(prev.x + prev.w - 5);
      }
    });
    return pts.sort((a, b) => a - b);
  }

  private async intro(): Promise<void> {
    const { ctx } = this;
    const { t, config } = ctx;
    if (ctx.audio.ctx) ctx.music(`level${this.idx + 1}` as 'level1');
    const sub = this.idx === 0 && config.metDate ? t('since', { date: formatDate(config.metDate, config.lang) }) : undefined;
    await ctx.ui.banner(t('level', { n: this.idx + 1 }), ctx.text.levelNames[this.idx], sub, 1500);
    if (!this.scene.isActive()) return;
    this.state = 'play';
    if (!ctx.opts.autoplay) {
      if (this.idx === 0) ctx.ui.hint(t('tapToJump'));
      if (this.idx === 1) void ctx.ui.toast(t('doubleJump'), 2600);
    }
  }

  private requestJump(): void {
    const { ctx } = this;
    if (!ctx.audio.ready) {
      // Started without the title screen (or audio was blocked): any tap starts it.
      ctx.audio.unlock();
      ctx.started = true;
      if (!ctx.audio.current) ctx.music(`level${this.idx + 1}` as 'level1');
    }
    if (this.state === 'play' || this.state === 'intro') this.jumpAt = this.time.now;
  }

  private jump(air: boolean): void {
    const b = this.pbody;
    this.jumpAt = -1;
    this.lastGrounded = -1e9;
    b.setVelocityY(-(air ? AIR_JUMP_VELOCITY : JUMP_VELOCITY));
    this.ctx.sfx(air ? 'jump2' : 'jump');
    this.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(0.78, 1.22);
    this.tweens.add({ targets: this.sprite, scaleX: 1, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
    if (air) this.fx.hearts.explode(5, b.center.x, b.bottom);
    else this.fx.dust.explode(5, b.center.x, b.bottom);
    if (!this.jumpedOnce) {
      this.jumpedOnce = true;
      this.ctx.ui.hint(null);
    }
  }

  update(time: number, delta: number): void {
    const b = this.pbody;
    if (!b) return;
    const grounded = b.blocked.down || b.touching.down;
    if (grounded) {
      this.lastGrounded = time;
      this.airJumps = 1;
    }

    if (this.state === 'play') {
      b.setVelocityX(WALK_SPEED);
      if (this.ctx.opts.autoplay) this.autopilot(grounded, time);

      if (this.jumpAt >= 0) {
        if (grounded || time - this.lastGrounded < COYOTE_MS) this.jump(false);
        else if (this.airJumps > 0 && time - this.jumpAt < 80) {
          this.airJumps--;
          this.jump(true);
        } else if (time - this.jumpAt > JUMP_BUFFER_MS) this.jumpAt = -1;
      }

      // Walking into a step: hint, then help.
      if (grounded && b.blocked.right) {
        this.stuckMs += delta;
        if (this.stuckMs > 1400 && !this.stuckHint) {
          this.stuckHint = true;
          this.ctx.ui.hint(this.ctx.t('stuck'));
        }
        if (this.stuckMs > 3800) {
          this.stuckMs = 0;
          this.jump(false);
        }
      } else if (this.stuckMs > 0) {
        this.stuckMs = 0;
        if (this.stuckHint) {
          this.stuckHint = false;
          this.ctx.ui.hint(null);
        }
      }

      // Hearts.
      for (const h of this.hearts) {
        if (h.collected || h.flying) continue;
        if (Math.abs(h.x - b.center.x) > HEART_MAGNET + 4) continue;
        if (Math.hypot(h.x - b.center.x, h.y - b.center.y) < HEART_MAGNET) void this.collect(h);
      }

      if (b.top > BASE_Y + 26) this.fall();

      const goalX = this.idx === 2 ? this.def.goal - 24 : this.def.goal;
      if (this.state === 'play' && b.center.x >= goalX) void this.reachGoal();
    } else if (this.state !== 'respawn') {
      b.setVelocityX(0);
    }

    // Landing squash.
    if (grounded && !this.wasGrounded && this.prevVy > 120) {
      this.tweens.killTweensOf(this.sprite);
      this.sprite.setScale(1.25, 0.8);
      this.tweens.add({ targets: this.sprite, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
      this.fx.dust.explode(4, b.center.x, b.bottom);
      this.ctx.sfx('land');
    }
    this.wasGrounded = grounded;
    this.prevVy = b.velocity.y;

    // Animation.
    if (this.syncSprite && this.state !== 'respawn' && this.state !== 'done') {
      const anim = !grounded ? 'from-jump' : Math.abs(b.velocity.x) > 1 ? 'from-walk' : 'from-idle';
      if (this.sprite.anims.currentAnim?.key !== anim) this.sprite.play(anim);
    }

    // Partner notices you coming.
    if (this.partner && this.partnerBubble && this.partnerBubble.scale === 0 && b.center.x > this.def.goal - 90) {
      this.ctx.sfx('heart');
      this.tweens.add({ targets: this.partnerBubble, scale: 1, duration: 360, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.partnerBubble, y: this.partnerBubble.y - 3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 360 });
    }
  }

  private afterPhysics(_time: number, delta: number): void {
    const b = this.pbody;
    if (!b) return;
    if (this.syncSprite) this.sprite.setPosition(Math.round(b.center.x), Math.round(b.bottom));
    if (this.state !== 'meet') {
      const target = Phaser.Math.Clamp(b.center.x - VIEW_W * 0.34, 0, this.def.length - VIEW_W);
      this.camX += (target - this.camX) * Math.min(1, delta * 0.009);
      this.cameras.main.scrollX = Math.round(this.camX);
    }
    this.backdrop.update(this.cameras.main.scrollX, this.time.now);
  }

  private autopilot(grounded: boolean, time: number): void {
    const x = this.pbody.center.x;
    while (this.autoIdx < this.autoPlan.length && x > this.autoPlan[this.autoIdx] + 14) this.autoIdx++;
    const next = this.autoPlan[this.autoIdx];
    if (next !== undefined && x >= next && grounded) {
      this.jumpAt = time;
      this.autoIdx++;
    }
  }

  private async collect(h: Heart): Promise<void> {
    if (h.collected) return;
    h.collected = true;
    const { ctx } = this;
    this.collected++;
    ctx.ui.setHearts(this.collected, 5);
    this.tweens.killTweensOf(h.sprite);
    this.tweens.add({ targets: h.sprite, scale: 1.8, alpha: 0, y: h.sprite.y - 10, duration: 260, ease: 'Cubic.easeOut', onComplete: () => h.sprite.destroy() });
    if (h.glow) {
      this.tweens.killTweensOf(h.glow);
      this.tweens.add({ targets: h.glow, scale: 3, alpha: 0, duration: 380, onComplete: () => h.glow?.destroy() });
    }
    this.fx.hearts.explode(h.memory ? 14 : 8, h.x, h.sprite.y);
    if (!h.memory) {
      ctx.sfx('heart');
      return;
    }
    this.fx.sparks.explode(10, h.x, h.sprite.y);
    ctx.sfx('memory');
    this.cameras.main.shake(140, 0.006);
    const mem = ctx.memoryFor(this.idx, h.index);
    if (!mem) return;
    const resume = this.state;
    this.state = 'card';
    this.physics.world.pause();
    this.sprite.anims.pause();
    ctx.audio.duck(true);
    await delay(this, 220);
    await ctx.ui.memory(mem.text, mem.n, mem.total, !!ctx.opts.autoplay);
    if (!this.scene.isActive()) return;
    ctx.audio.duck(false);
    this.physics.world.resume();
    this.sprite.anims.resume();
    this.state = resume === 'card' ? 'play' : resume;
  }

  private fall(): void {
    const { ctx } = this;
    const b = this.pbody;
    this.state = 'respawn';
    ctx.sfx('fall');
    this.sprite.play('from-fall');
    this.fx.hearts.explode(10, b.center.x, BASE_Y + 20);
    const x = b.center.x;
    const gap =
      this.gaps.find((g) => x >= g.start - 14 && x <= g.end + 14) ??
      [...this.gaps].reverse().find((g) => g.start <= x) ??
      this.gaps[0];
    this.time.delayedCall(520, () => {
      if (!gap) return;
      gap.falls++;
      const rx = Math.max(gap.fromX + 10, gap.start - 46);
      const surface = BASE_Y - gap.fromH;
      b.reset(rx, surface - PLAYER_BODY.h / 2);
      this.camX = Math.max(0, rx - VIEW_W * 0.34);
      this.sprite.setPosition(rx, surface).play('from-idle');
      this.sprite.setAlpha(0.3);
      this.tweens.add({ targets: this.sprite, alpha: 1, duration: 90, yoyo: true, repeat: 3, onComplete: () => this.sprite.setAlpha(1) });
      this.fx.hearts.explode(8, rx, surface - 12);
      ctx.sfx('respawn');
      if (gap.falls >= 2 && !gap.bridged) this.buildBridge(gap);
      else if (!ctx.opts.autoplay) {
        ctx.ui.hint(ctx.t('tapToJump'));
        this.time.delayedCall(2600, () => {
          if (this.state === 'play' && !this.stuckHint) ctx.ui.hint(null);
        });
      }
      this.time.delayedCall(700, () => {
        if (this.state === 'respawn') this.state = 'play';
      });
    });
  }

  private buildBridge(gap: Gap): void {
    gap.bridged = true;
    const { ctx } = this;
    const y = BASE_Y - gap.fromH;
    const z = this.add.zone((gap.start + gap.end) / 2, y + 3, gap.end - gap.start + 4, 6);
    this.physics.add.existing(z, true);
    this.physics.add.collider(this.player, z);
    let i = 0;
    for (let x = gap.start - 1; x < gap.end; x += 9, i++) {
      const p = this.add.image(x + 5, y + 4, 'bridge').setDepth(21).setScale(0);
      this.tweens.add({ targets: p, scale: 1, duration: 260, delay: i * 70, ease: 'Back.easeOut' });
    }
    ctx.sfx('bridge');
    ctx.ui.hint(null);
    void ctx.ui.toast(ctx.t('heartBridge'));
  }

  private async reachGoal(): Promise<void> {
    const missing = this.hearts.filter((h) => !h.collected);
    if (missing.length) {
      // Nobody misses a memory: leftover hearts fly to you.
      this.state = 'rescue';
      this.pbody.setVelocityX(0);
      for (const h of missing) {
        if (!this.scene.isActive()) return;
        h.flying = true;
        this.tweens.killTweensOf(h.sprite);
        if (h.glow) this.tweens.killTweensOf(h.glow);
        const b = this.pbody;
        await new Promise<void>((resolve) => {
          this.tweens.add({
            targets: [h.sprite, h.glow].filter(Boolean),
            x: b.center.x,
            y: b.center.y,
            duration: 520,
            ease: 'Cubic.easeIn',
            onComplete: () => resolve(),
          });
        });
        await this.collect(h);
        await delay(this, 160);
      }
    }
    if (this.idx === 2) void this.meet();
    else void this.finishLevel();
  }

  private async finishLevel(): Promise<void> {
    const { ctx } = this;
    this.state = 'done';
    this.pbody.setVelocity(0, 0);
    this.sprite.play('from-cheer');
    ctx.ui.hint(null);
    ctx.sfx('level');
    const b = this.pbody;
    this.fx.confetti.explode(36, b.center.x, b.top - 6);
    await ctx.ui.levelComplete();
    if (!this.scene.isActive()) return;
    if (ctx.opts.preview && this.idx === 0) {
      ctx.ui.hideHud();
      ctx.ui.previewEnd();
      ctx.opts.onPreviewEnd?.();
      return;
    }
    const cam = this.cameras.main;
    cam.fadeOut(420, 255, 240, 246);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('level', { level: this.idx + 1 }));
  }

  private async meet(): Promise<void> {
    const { ctx } = this;
    const partner = this.partner!;
    this.state = 'meet';
    this.pbody.setVelocity(0, 0);
    ctx.ui.hint(null);
    ctx.ui.hideHud();
    this.sprite.play('from-idle');
    await delay(this, 350);
    ctx.sfx('meet');
    partner.play('to-cheer');
    this.syncSprite = false;
    if (this.partnerBubble) this.tweens.add({ targets: this.partnerBubble, scale: 0, duration: 200 });
    const midX = (this.sprite.x + partner.x) / 2;
    const cam = this.cameras.main;
    cam.pan(midX, BASE_Y - 34, 1100, 'Sine.easeInOut');
    cam.zoomTo(1.45, 1100, 'Sine.easeInOut');
    for (const s of [this.sprite, partner]) this.tweens.add({ targets: s, y: BASE_Y - 9, duration: 190, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });
    await delay(this, 700);
    this.sprite.play('from-cheer');
    const heart = this.add.image(midX, BASE_Y - 40, 'heartHuge').setDepth(46).setScale(0);
    this.tweens.add({ targets: heart, scale: 0.8, duration: 520, ease: 'Back.easeOut' });
    this.tweens.add({ targets: heart, y: BASE_Y - 44, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 520 });
    this.fx.hearts.explode(22, midX, BASE_Y - 40);
    this.fx.sparks.explode(12, midX, BASE_Y - 40);
    cam.shake(160, 0.004);
    await delay(this, 2300);
    if (!this.scene.isActive()) return;
    cam.fadeOut(900, 20, 14, 54);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('ending'));
  }
}
