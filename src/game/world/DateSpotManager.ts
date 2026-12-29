import Phaser from 'phaser';
import { getDateSpotForArea, type DateSpotDefinition } from '../../data/dateSpots.ts';
import { TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITESHEET_FRAMES, SPRITE_KEYS } from '../assets/assetConfig.ts';

export const DATE_SPOT_RADIUS_PX = 28;

export class DateSpotManager {
  private spot: DateSpotDefinition | null = null;
  private worldX = 0;
  private worldY = 0;
  private objects: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private indicator: Phaser.GameObjects.Sprite | null = null;
  private activeDateHearts: Phaser.GameObjects.Sprite[] = [];
  private activeDateTimer: Phaser.Time.TimerEvent | null = null;

  public spawnForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    endingCompleted: boolean
  ): void {
    this.destroy();

    const spot = getDateSpotForArea(areaId);
    if (!spot) return;

    this.spot = spot;
    this.worldX = spot.tileX * TILE_SIZE + TILE_SIZE / 2;
    this.worldY = spot.tileY * TILE_SIZE + TILE_SIZE / 2;

    // Render cozy physical props (picnic blanket / tea tray)
    if (spot.propKey === 'picnic_blanket' && scene.textures.exists(SPRITE_KEYS.picnicBlanket)) {
      const blanket = scene.add.image(this.worldX, this.worldY, SPRITE_KEYS.picnicBlanket);
      blanket.setDepth(1);
      this.objects.push(blanket);

      // Gentle teacup steam wisps rising off the picnic blanket
      this.spawnSteamWisp(scene, this.worldX - 10, this.worldY + 2);
      this.spawnSteamWisp(scene, this.worldX - 3, this.worldY + 2);
    } else if (spot.propKey === 'tea_tray' && scene.textures.exists(SPRITE_KEYS.teaTray)) {
      const tray = scene.add.image(this.worldX, this.worldY, SPRITE_KEYS.teaTray);
      tray.setDepth(3);
      this.objects.push(tray);
      this.spawnSteamWisp(scene, this.worldX + 2, this.worldY - 2);
    }

    // Subtle pulsing glowing heart indicator marking unlocked couple date spots
    const ind = scene.add.sprite(
      this.worldX,
      this.worldY - 12,
      SPRITE_KEYS.particles,
      SPRITESHEET_FRAMES.particles.heartFrame
    );
    ind.setScale(0.68);
    ind.setTint(0xffa8c2);
    ind.setDepth(972);
    ind.setVisible(endingCompleted);
    ind.setAlpha(endingCompleted ? 0.9 : 0);
    this.indicator = ind;
    this.objects.push(ind);

    const floatTween = scene.tweens.add({
      targets: ind,
      y: { from: this.worldY - 15, to: this.worldY - 10 },
      alpha: { from: 0.65, to: 1 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(floatTween);
  }

  public setUnlocked(unlocked: boolean): void {
    if (this.indicator) {
      this.indicator.setVisible(unlocked);
      this.indicator.setAlpha(unlocked ? 0.9 : 0);
    }
  }

  public getNearbySpot(px: number, py: number): {
    spot: DateSpotDefinition;
    x: number;
    y: number;
  } | null {
    if (!this.spot) return null;
    const dist = Phaser.Math.Distance.Between(px, py, this.worldX, this.worldY);
    if (dist <= DATE_SPOT_RADIUS_PX) {
      return { spot: this.spot, x: this.worldX, y: this.worldY };
    }
    return null;
  }

  public startDateHearts(scene: Phaser.Scene): void {
    this.stopDateHearts();
    const spawn = () => {
      const hx = this.worldX + (Math.random() - 0.5) * 32;
      const hy = this.worldY - 8;
      const h = scene.add.sprite(
        hx,
        hy,
        SPRITE_KEYS.particles,
        Math.random() > 0.35
          ? SPRITESHEET_FRAMES.particles.heartFrame
          : SPRITESHEET_FRAMES.particles.sparkleFrame
      );
      h.setDepth(995);
      h.setScale(0.55);
      h.setTint(Math.random() > 0.5 ? 0xf5a6be : 0xffe8a6);
      this.activeDateHearts.push(h);

      scene.tweens.add({
        targets: h,
        y: hy - 26,
        alpha: 0,
        scale: 0.8,
        duration: 1400,
        ease: 'Sine.easeOut',
        onComplete: () => {
          h.destroy();
          this.activeDateHearts = this.activeDateHearts.filter((item) => item !== h);
        },
      });
    };

    spawn();
    this.activeDateTimer = scene.time.addEvent({
      delay: 480,
      loop: true,
      callback: spawn,
    });
  }

  public stopDateHearts(): void {
    if (this.activeDateTimer) {
      try {
        this.activeDateTimer.remove(false);
      } catch {
        // Ignore cleanup errors.
      }
      this.activeDateTimer = null;
    }
    for (const h of this.activeDateHearts) {
      try {
        h.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeDateHearts = [];
  }

  private spawnSteamWisp(scene: Phaser.Scene, x: number, y: number): void {
    const wisp = scene.add.circle(x, y, 1.5, 0xfffaf0, 0.45);
    wisp.setDepth(968);
    this.objects.push(wisp);

    const rise = scene.tweens.add({
      targets: wisp,
      y: { from: y, to: y - 11 },
      x: { from: x - 1, to: x + 1.5 },
      alpha: { from: 0.45, to: 0 },
      scale: { from: 0.7, to: 1.5 },
      duration: 1700 + Math.floor(Math.random() * 600),
      repeat: -1,
      ease: 'Sine.easeOut',
    });
    this.tweens.push(rise);
  }

  public destroy(): void {
    this.stopDateHearts();
    for (const tween of this.tweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tweens = [];

    for (const obj of this.objects) {
      try {
        obj.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.objects = [];
    this.indicator = null;
    this.spot = null;
  }
}
