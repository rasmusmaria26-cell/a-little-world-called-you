import Phaser from 'phaser';
import { audioManager } from '../../audio/AudioManager.ts';
import { PLAYER_ANIMATIONS, SPRITE_KEYS } from '../assets/assetConfig.ts';
import type { FacingDirection } from '../../shared/types.ts';

export class Player extends Phaser.Physics.Arcade.Sprite {
  public facing: FacingDirection = 'down';
  public moving = false;
  public paused = false;
  public readonly moveSpeed = 72;
  private shadow: Phaser.GameObjects.Ellipse;
  private stepDustTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, facing: FacingDirection = 'down') {
    super(scene, x, y, SPRITE_KEYS.player, 0);

    this.shadow = scene.add.ellipse(x, y + 7, 11, 5, 0x1b1620, 0.3);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.75);
    this.facing = facing;

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setCollideWorldBounds(true);
      body.setSize(10, 8);
      body.setOffset(3, 24);
    }

    this.playIdleAnimation();
    this.updateDepth();
  }

  public setFacing(facing: FacingDirection): void {
    this.facing = facing;
    if (!this.moving) {
      this.playIdleAnimation();
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopMovement();
    }
  }

  public stopMovement(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setVelocity(0, 0);
    }
    this.moving = false;
    this.playIdleAnimation();
  }

  public placeAt(x: number, y: number, facing?: FacingDirection): void {
    if (facing) {
      this.facing = facing;
    }
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.reset(x, y);
    } else {
      this.setPosition(x, y);
    }
    this.moving = false;
    this.playIdleAnimation();
    this.updateDepth();
  }

  public applyMovement(inputX: number, inputY: number, surface: 'wood' | 'grass' | 'stone' = 'grass'): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;

    if (this.paused) {
      this.stopMovement();
      return;
    }

    const len = Math.hypot(inputX, inputY);
    if (len < 0.05) {
      if (this.moving || body.velocity.x !== 0 || body.velocity.y !== 0) {
        this.stopMovement();
      }
      return;
    }

    const nx = len > 1 ? inputX / len : inputX;
    const ny = len > 1 ? inputY / len : inputY;

    // Normalize full direction for crisp, consistent diagonal speed
    const normLen = Math.hypot(nx, ny);
    const vx = normLen > 0 ? (nx / normLen) * this.moveSpeed : 0;
    const vy = normLen > 0 ? (ny / normLen) * this.moveSpeed : 0;

    body.setVelocity(vx, vy);
    this.moving = true;

    if (Math.abs(nx) > Math.abs(ny)) {
      this.facing = nx < 0 ? 'left' : 'right';
    } else {
      this.facing = ny < 0 ? 'up' : 'down';
    }

    const walkAnim = PLAYER_ANIMATIONS[this.facing].walk.key;
    if (this.scene.anims.exists(walkAnim)) {
      this.anims.play(walkAnim, true);
    }

    // Spawn cozy rate-limited footstep dust puffs + gentle surface-aware step audio
    const now = this.scene.time.now;
    if (now - this.stepDustTimer >= 210) {
      this.stepDustTimer = now;
      audioManager.playFootstep(surface);
      const puff = this.scene.add.circle(
        this.x + (Math.random() - 0.5) * 4,
        this.y + 7,
        1.8,
        0xfff2dc,
        0.48
      );
      puff.setDepth(Math.round(this.y + 5));
      this.scene.tweens.add({
        targets: puff,
        y: puff.y - 3,
        scale: 1.9,
        alpha: 0,
        duration: 360,
        ease: 'Quad.easeOut',
        onComplete: () => {
          puff.destroy();
        },
      });
    }
  }

  public updateDepth(): void {
    const depth = Math.round(this.y + 8);
    this.setDepth(depth);
    this.shadow.setPosition(this.x, this.y + 7);
    this.shadow.setDepth(depth - 1);
  }

  public override destroy(fromScene?: boolean): void {
    try {
      this.shadow.destroy();
    } catch {
      // Ignore already-destroyed shadow.
    }
    super.destroy(fromScene);
  }

  private playIdleAnimation(): void {
    const idleAnim = PLAYER_ANIMATIONS[this.facing].idle.key;
    if (this.scene.anims.exists(idleAnim)) {
      this.anims.play(idleAnim, true);
    } else {
      const fallbackFrame = PLAYER_ANIMATIONS[this.facing].idle.frames[0] ?? 0;
      this.setFrame(fallbackFrame);
    }
  }
}
