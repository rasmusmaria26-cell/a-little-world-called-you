import Phaser from 'phaser';
import { GIRLFRIEND_ANIMATIONS, SPRITESHEET_FRAMES, SPRITE_KEYS } from '../assets/assetConfig.ts';
import type { FacingDirection } from '../../shared/types.ts';
import type { Player } from './Player.ts';

interface TrailPoint {
  x: number;
  y: number;
  facing: FacingDirection;
}

/**
 * Non-solid companion sprite representing the female partner accompanying
 * the male protagonist across every area after the birthday ending is completed.
 * Follows a smooth breadcrumb trail along the player's exact path so she never
 * gets snagged on walls, fences, furniture, or bridges.
 */
export class Companion extends Phaser.GameObjects.Sprite {
  private shadow: Phaser.GameObjects.Ellipse;
  private trail: TrailPoint[] = [];
  private facing: FacingDirection = 'down';
  private moving = false;
  private lastHeartMs = 0;

  private readonly minSampleDist = 2.5;
  private readonly followDistance = 20;
  private readonly maxTrailLength = 40;
  private readonly followSpeed = 68;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    facing: FacingDirection = 'down'
  ) {
    super(scene, x, y, SPRITE_KEYS.girlfriend, 0);
    this.facing = facing;

    this.shadow = scene.add.ellipse(x, y + 7, 11, 5, 0x1b1620, 0.28);
    scene.add.existing(this);
    this.setOrigin(0.5, 0.75);

    this.playIdle();
    this.updateDepth();
  }

  public resetBehind(player: Player): void {
    let ox = -18;
    let oy = 0;
    if (player.facing === 'up') {
      ox = 0;
      oy = 18;
    } else if (player.facing === 'down') {
      ox = 0;
      oy = -18;
    } else if (player.facing === 'left') {
      ox = 18;
      oy = 0;
    }

    const tx = player.x + ox;
    const ty = player.y + oy;
    this.setPosition(tx, ty);
    this.facing = player.facing;
    this.moving = false;
    this.trail = [
      { x: tx, y: ty, facing: player.facing },
      { x: player.x, y: player.y, facing: player.facing },
    ];
    this.playIdle();
    this.updateDepth();
  }

  public follow(player: Player, deltaMs: number): void {
    if (!this.active) return;

    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= this.minSampleDist) {
      this.trail.push({ x: player.x, y: player.y, facing: player.facing });
      if (this.trail.length > this.maxTrailLength) {
        this.trail.shift();
      }
    }

    const distToPlayer = Math.hypot(player.x - this.x, player.y - this.y);
    if (distToPlayer <= this.followDistance) {
      if (this.moving) {
        this.moving = false;
        this.playIdle();
        this.maybeShowCatchUpHeart();
      }
      this.updateDepth();
      return;
    }

    // Consume oldest trail point while keeping her gently behind the player
    let target: TrailPoint = { x: player.x, y: player.y, facing: player.facing };
    if (this.trail.length > 0) {
      target = this.trail[0];
      const distToTarget = Math.hypot(target.x - this.x, target.y - this.y);
      if (distToTarget < 4 && this.trail.length > 1) {
        this.trail.shift();
        target = this.trail[0];
      }
    }

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.5) {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      // Catch up slightly faster if far behind (e.g. after teleporting)
      const speedBoost = distToPlayer > 48 ? 1.55 : 1;
      const step = Math.min(dist, this.followSpeed * speedBoost * dt);
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.facing = dx < 0 ? 'left' : 'right';
      } else {
        this.facing = dy < 0 ? 'up' : 'down';
      }

      this.moving = true;
      const walkKey = GIRLFRIEND_ANIMATIONS[this.facing].walk.key;
      if (this.scene.anims.exists(walkKey)) {
        this.anims.play(walkKey, true);
      }
    } else if (this.moving) {
      this.moving = false;
      this.playIdle();
    }

    this.updateDepth();
  }

  public updateDepth(): void {
    const depth = Math.round(this.y + 8);
    this.setDepth(depth);
    this.shadow.setPosition(this.x, this.y + 7);
    this.shadow.setDepth(depth - 1);
  }

  private playIdle(): void {
    const idleKey = GIRLFRIEND_ANIMATIONS[this.facing].idle.key;
    if (this.scene.anims.exists(idleKey)) {
      this.anims.play(idleKey, true);
    } else {
      const fallback = GIRLFRIEND_ANIMATIONS[this.facing].idle.frames[0] ?? 0;
      this.setFrame(fallback);
    }
  }

  private maybeShowCatchUpHeart(): void {
    const now = this.scene.time.now;
    if (now - this.lastHeartMs < 5500) return;
    this.lastHeartMs = now;

    const heart = this.scene.add.sprite(
      this.x,
      this.y - 24,
      SPRITE_KEYS.particles,
      SPRITESHEET_FRAMES.particles.heartFrame
    );
    heart.setScale(0.55);
    heart.setTint(0xf5d8db);
    heart.setDepth(995);

    this.scene.tweens.add({
      targets: heart,
      y: this.y - 38,
      alpha: 0,
      scale: 0.72,
      duration: 950,
      ease: 'Sine.easeOut',
      onComplete: () => {
        heart.destroy();
      },
    });
  }

  public override destroy(fromScene?: boolean): void {
    try {
      this.shadow.destroy();
    } catch {
      // Ignore already-destroyed shadow.
    }
    super.destroy(fromScene);
  }
}
