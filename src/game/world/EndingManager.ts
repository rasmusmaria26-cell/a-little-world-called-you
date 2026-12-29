import Phaser from 'phaser';
import { audioManager } from '../../audio/AudioManager.ts';
import { TOTAL_LETTERS } from '../../shared/areas.ts';
import {
  GIRLFRIEND_ANIMATIONS,
  SPRITESHEET_FRAMES,
  SPRITE_KEYS,
} from '../assets/assetConfig.ts';
import { GARDEN_CHERRY_TREE_POS } from './areas/garden.ts';
import type { GiftRuntime } from './types.ts';

export const GIFT_PROXIMITY_RADIUS_PX = 26;

const GIRLFRIEND_TARGET_POS = {
  x: GARDEN_CHERRY_TREE_POS.x + 22,
  y: GARDEN_CHERRY_TREE_POS.y + 40,
};

export class EndingManager {
  private scene: Phaser.Scene | null = null;
  private gift: GiftRuntime | null = null;
  private girlfriendSprite: Phaser.GameObjects.Sprite | null = null;
  private girlfriendShadow: Phaser.GameObjects.Ellipse | null = null;
  private girlfriendHeart: Phaser.GameObjects.Sprite | null = null;
  private heartNodes: Phaser.GameObjects.Sprite[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private isAnimating = false;

  public attach(
    scene: Phaser.Scene,
    gift: GiftRuntime | null,
    endingCompleted: boolean,
    suppressRestingGirlfriend = false
  ): void {
    this.destroy();
    this.scene = scene;
    this.gift = gift;

    if (!gift) return;

    if (endingCompleted) {
      gift.sprite.setFrame(SPRITESHEET_FRAMES.gift.openFrame);
      if (!suppressRestingGirlfriend) {
        this.spawnGirlfriendAtRest();
      }
      this.spawnSubtleOpenSparkle();
    } else {
      gift.sprite.setFrame(SPRITESHEET_FRAMES.gift.closedFrame);
    }
  }

  public getGirlfriendPosition(): { x: number; y: number } {
    if (this.girlfriendSprite && this.girlfriendSprite.active) {
      return { x: this.girlfriendSprite.x, y: this.girlfriendSprite.y };
    }
    return { ...GIRLFRIEND_TARGET_POS };
  }

  public hideGirlfriend(): void {
    if (this.girlfriendHeart) {
      try {
        this.girlfriendHeart.destroy();
      } catch {
        // Ignore sprite cleanup errors.
      }
      this.girlfriendHeart = null;
    }
    if (this.girlfriendSprite) {
      try {
        this.girlfriendSprite.destroy();
      } catch {
        // Ignore sprite cleanup errors.
      }
      this.girlfriendSprite = null;
    }
    if (this.girlfriendShadow) {
      try {
        this.girlfriendShadow.destroy();
      } catch {
        // Ignore shadow cleanup errors.
      }
      this.girlfriendShadow = null;
    }
  }

  public isWithinRange(px: number, py: number, radius = GIFT_PROXIMITY_RADIUS_PX): boolean {
    if (!this.gift) return false;
    return Phaser.Math.Distance.Between(px, py, this.gift.x, this.gift.y) <= radius;
  }

  public triggerGiftSequence(alreadyCompleted: boolean, onComplete: () => void): void {
    if (!this.scene || !this.gift || this.isAnimating) return;

    this.isAnimating = true;
    this.clearVisualEffects();

    const scene = this.scene;
    const giftSprite = this.gift.sprite;
    giftSprite.setFrame(SPRITESHEET_FRAMES.gift.openFrame);

    const popTween = scene.tweens.add({
      targets: giftSprite,
      scaleX: { from: 1, to: 1.25 },
      scaleY: { from: 1, to: 1.25 },
      duration: 180,
      yoyo: true,
      ease: 'Back.easeOut',
    });
    this.tweens.push(popTween);

    audioManager.playSfx('sfx_birthday_ending');

    // Reveal the female character stepping out gently beside the cherry blossom tree
    this.animateGirlfriendEntrance(alreadyCompleted);

    // Arrange 26 glowing nodes into a parametric heart around the cherry blossom tree & couple
    const centerX = GARDEN_CHERRY_TREE_POS.x;
    const centerY = GARDEN_CHERRY_TREE_POS.y + 4;
    const scale = 2.55;

    for (let i = 0; i < TOTAL_LETTERS; i += 1) {
      const t = (i / TOTAL_LETTERS) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      const targetX = centerX + hx * scale;
      const targetY = centerY + hy * scale;

      const frame =
        i % 2 === 0
          ? SPRITESHEET_FRAMES.particles.heartFrame
          : SPRITESHEET_FRAMES.particles.sparkleFrame;

      const node = scene.add.sprite(
        this.gift.x,
        this.gift.y - 4,
        SPRITE_KEYS.particles,
        frame
      );
      node.setDepth(990);
      node.setScale(0.35);
      node.setAlpha(0);
      node.setTint(i % 3 === 0 ? 0xe8afc0 : i % 3 === 1 ? 0xf5d8db : 0xb8a9d6);
      this.heartNodes.push(node);

      const flyTween = scene.tweens.add({
        targets: node,
        x: targetX,
        y: targetY,
        scale: 0.82,
        alpha: 1,
        delay: i * 20,
        duration: 460,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (!node.active) return;
          const pulse = scene.tweens.add({
            targets: node,
            scale: { from: 0.75, to: 0.94 },
            alpha: { from: 0.85, to: 1 },
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.tweens.push(pulse);
        },
      });
      this.tweens.push(flyTween);
    }

    const doneTimer = scene.time.delayedCall(alreadyCompleted ? 700 : 1200, () => {
      this.isAnimating = false;
      onComplete();
    });
    this.timers.push(doneTimer);
  }

  private ensureGirlfriendObjects(x: number, y: number, alpha: number): void {
    if (!this.scene) return;
    if (!this.girlfriendShadow) {
      this.girlfriendShadow = this.scene.add.ellipse(x, y + 7, 11, 5, 0x1b1620, 0.28 * alpha);
      this.girlfriendShadow.setDepth(Math.round(y + 7));
    }
    if (!this.girlfriendSprite) {
      this.girlfriendSprite = this.scene.add.sprite(x, y, SPRITE_KEYS.girlfriend, 0);
      this.girlfriendSprite.setOrigin(0.5, 0.75);
      this.girlfriendSprite.setAlpha(alpha);
      this.girlfriendSprite.setDepth(Math.round(y + 8));
    }
  }

  private spawnGirlfriendAtRest(): void {
    if (!this.scene) return;
    const { x, y } = GIRLFRIEND_TARGET_POS;
    this.ensureGirlfriendObjects(x, y, 1);

    if (this.girlfriendSprite) {
      const idleKey = GIRLFRIEND_ANIMATIONS.down.idle.key;
      if (this.scene.anims.exists(idleKey)) {
        this.girlfriendSprite.play(idleKey);
      }
      this.girlfriendSprite.setDepth(Math.round(y + 8));
    }
    if (this.girlfriendShadow) {
      this.girlfriendShadow.setPosition(x, y + 7);
      this.girlfriendShadow.setAlpha(0.28);
      this.girlfriendShadow.setDepth(Math.round(y + 7));
    }
    this.spawnGirlfriendHeart(x, y - 28);
  }

  private animateGirlfriendEntrance(alreadyCompleted: boolean): void {
    if (!this.scene) return;
    const startX = GIRLFRIEND_TARGET_POS.x + 2;
    const startY = alreadyCompleted ? GIRLFRIEND_TARGET_POS.y - 4 : GARDEN_CHERRY_TREE_POS.y + 14;
    const endX = GIRLFRIEND_TARGET_POS.x;
    const endY = GIRLFRIEND_TARGET_POS.y;

    this.ensureGirlfriendObjects(startX, startY, alreadyCompleted ? 1 : 0);
    const sprite = this.girlfriendSprite;
    const shadow = this.girlfriendShadow;
    if (!sprite || !shadow) return;

    const walkKey = GIRLFRIEND_ANIMATIONS.down.walk.key;
    const idleKey = GIRLFRIEND_ANIMATIONS.down.idle.key;
    if (this.scene.anims.exists(walkKey)) {
      sprite.play(walkKey);
    }

    const walkTween = this.scene.tweens.add({
      targets: sprite,
      x: endX,
      y: endY,
      alpha: 1,
      duration: alreadyCompleted ? 250 : 680,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        if (!sprite.active) return;
        sprite.setDepth(Math.round(sprite.y + 8));
        if (shadow.active) {
          shadow.setPosition(sprite.x, sprite.y + 7);
          shadow.setAlpha(0.28 * sprite.alpha);
          shadow.setDepth(Math.round(sprite.y + 7));
        }
      },
      onComplete: () => {
        if (!this.scene || !sprite.active) return;
        if (this.scene.anims.exists(idleKey)) {
          sprite.play(idleKey);
        }
        this.spawnGirlfriendHeart(endX, endY - 28);
      },
    });
    this.tweens.push(walkTween);
  }

  private spawnGirlfriendHeart(x: number, y: number): void {
    if (!this.scene) return;
    if (this.girlfriendHeart) {
      this.girlfriendHeart.destroy();
      this.girlfriendHeart = null;
    }
    const heart = this.scene.add.sprite(
      x,
      y,
      SPRITE_KEYS.particles,
      SPRITESHEET_FRAMES.particles.heartFrame
    );
    heart.setDepth(992);
    heart.setScale(0.7);
    heart.setTint(0xf5d8db);
    this.girlfriendHeart = heart;

    const bob = this.scene.tweens.add({
      targets: heart,
      y: { from: y - 2, to: y + 2 },
      alpha: { from: 0.78, to: 1 },
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(bob);
  }

  private spawnSubtleOpenSparkle(): void {
    if (!this.scene || !this.gift) return;
    const sparkle = this.scene.add.sprite(
      this.gift.x,
      this.gift.y - 10,
      SPRITE_KEYS.particles,
      SPRITESHEET_FRAMES.particles.heartFrame
    );
    sparkle.setDepth(Math.round(this.gift.y + 16));
    sparkle.setScale(0.75);
    sparkle.setTint(0xf5d8db);
    this.heartNodes.push(sparkle);

    const floatTween = this.scene.tweens.add({
      targets: sparkle,
      y: { from: this.gift.y - 12, to: this.gift.y - 8 },
      alpha: { from: 0.7, to: 1 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(floatTween);
  }

  private clearVisualEffects(): void {
    for (const timer of this.timers) {
      try {
        timer.remove(false);
      } catch {
        // Ignore timer cleanup errors.
      }
    }
    this.timers = [];

    for (const tween of this.tweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore tween cleanup errors.
      }
    }
    this.tweens = [];

    for (const node of this.heartNodes) {
      try {
        node.destroy();
      } catch {
        // Ignore sprite cleanup errors.
      }
    }
    this.heartNodes = [];

    if (this.girlfriendHeart) {
      try {
        this.girlfriendHeart.destroy();
      } catch {
        // Ignore sprite cleanup errors.
      }
      this.girlfriendHeart = null;
    }

    if (this.girlfriendSprite) {
      try {
        this.girlfriendSprite.destroy();
      } catch {
        // Ignore sprite cleanup errors.
      }
      this.girlfriendSprite = null;
    }

    if (this.girlfriendShadow) {
      try {
        this.girlfriendShadow.destroy();
      } catch {
        // Ignore shadow cleanup errors.
      }
      this.girlfriendShadow = null;
    }
  }

  public destroy(): void {
    this.isAnimating = false;
    this.clearVisualEffects();
    this.gift = null;
    this.scene = null;
  }
}
