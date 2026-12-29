import Phaser from 'phaser';
import { TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITE_KEYS, TILE_INDEX } from '../assets/assetConfig.ts';
import type { AreaMapDefinition } from './types.ts';

interface BirdEntity {
  sprite: Phaser.GameObjects.Sprite;
  homeX: number;
  homeY: number;
  state: 'perched' | 'flying' | 'returning';
  vx: number;
  vy: number;
  hopTimer: number;
  awayTimer: number;
  wingPhase: number;
}

interface FishEntity {
  sprite: Phaser.GameObjects.Sprite;
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  phase: number;
  rippleTimer: number;
}

/**
 * Adds cozy interactive wildlife:
 * - Meadow: tiny robin/sparrow birds that hop peacefully near fences/clearings
 *   and flutter away playfully when the player approaches, then resettle.
 * - Lake: subtle silver-blue/lavender fish silhouettes gliding smoothly under
 *   the water mask with occasional expanding water ripples.
 */
export class WildlifeManager {
  private birds: BirdEntity[] = [];
  private fishes: FishEntity[] = [];
  private objects: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private fishMask: Phaser.Display.Masks.GeometryMask | null = null;
  private fishMaskGraphics: Phaser.GameObjects.Graphics | null = null;
  private elapsedSec = 0;

  public buildForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition
  ): void {
    this.destroy();
    this.elapsedSec = 0;

    if (areaId === 'meadow') {
      const birdSpots: Array<[number, number]> = [
        [156, 128],
        [284, 152],
        [404, 118],
        [192, 272],
        [418, 286],
        [524, 156],
      ];
      for (let i = 0; i < birdSpots.length; i += 1) {
        const [bx, by] = birdSpots[i];
        const sprite = scene.add.sprite(bx, by, SPRITE_KEYS.bird, 0);
        sprite.setDepth(Math.round(by + 6));
        sprite.setFlipX(i % 2 === 0);
        this.objects.push(sprite);
        this.birds.push({
          sprite,
          homeX: bx,
          homeY: by,
          state: 'perched',
          vx: 0,
          vy: 0,
          hopTimer: 1.2 + Math.random() * 2.5,
          awayTimer: 0,
          wingPhase: 0,
        });
      }
    } else if (areaId === 'lake') {
      // Mask strictly to lake water tiles so fish never swim onto land or over bridge!
      const T = TILE_INDEX.lake;
      const g = scene.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      for (let r = 0; r < mapDef.rows; r += 1) {
        for (let c = 0; c < mapDef.cols; c += 1) {
          const id = mapDef.groundData[r][c];
          if (id === T.WATER_A || id === T.WATER_B) {
            g.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }
      this.fishMaskGraphics = g;
      this.fishMask = g.createGeometryMask();

      const fishConfigs = [
        { cx: 318, cy: 112, rx: 32, ry: 18, speed: 0.55, phase: 0.2 },
        { cx: 374, cy: 146, rx: 28, ry: 16, speed: -0.48, phase: 1.4 },
        { cx: 332, cy: 298, rx: 34, ry: 20, speed: 0.45, phase: 2.3 },
        { cx: 382, cy: 336, rx: 24, ry: 14, speed: -0.6, phase: 3.1 },
        { cx: 344, cy: 182, rx: 22, ry: 10, speed: 0.52, phase: 4.5 },
      ];
      for (const cfg of fishConfigs) {
        const sprite = scene.add.sprite(cfg.cx, cfg.cy, SPRITE_KEYS.fish, 0);
        sprite.setDepth(2);
        sprite.setAlpha(0.75);
        sprite.setMask(this.fishMask);
        this.objects.push(sprite);
        this.fishes.push({
          sprite,
          centerX: cfg.cx,
          centerY: cfg.cy,
          radiusX: cfg.rx,
          radiusY: cfg.ry,
          speed: cfg.speed,
          phase: cfg.phase,
          rippleTimer: 2.5 + Math.random() * 3.5,
        });
      }
    }
  }

  public update(scene: Phaser.Scene, playerX: number, playerY: number, deltaMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    this.elapsedSec += dt;

    // Update interactive Meadow birds
    for (const bird of this.birds) {
      const sp = bird.sprite;
      if (!sp.active) continue;

      if (bird.state === 'perched') {
        const dist = Math.hypot(playerX - sp.x, playerY - sp.y);
        if (dist < 44) {
          // Flutter away playfully from the player!
          const angle = Math.atan2(sp.y - playerY, sp.x - playerX) - 0.35;
          bird.vx = Math.cos(angle) * 56;
          bird.vy = Math.sin(angle) * 34 - 28;
          bird.state = 'flying';
          bird.awayTimer = 2.6;
          sp.setFlipX(bird.vx < 0);
          continue;
        }

        bird.hopTimer -= dt;
        if (bird.hopTimer <= 0) {
          bird.hopTimer = 1.6 + Math.random() * 2.4;
          sp.setFrame(1);
          const hopDx = (Math.random() - 0.5) * 8;
          const nextX = Phaser.Math.Clamp(sp.x + hopDx, bird.homeX - 16, bird.homeX + 16);
          sp.setFlipX(nextX < sp.x);
          const hopTween = scene.tweens.add({
            targets: sp,
            x: nextX,
            y: { from: sp.y, to: sp.y - 4 },
            duration: 130,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
              if (sp.active && bird.state === 'perched') {
                sp.setFrame(0);
              }
            },
          });
          this.tweens.push(hopTween);
        }
      } else if (bird.state === 'flying') {
        bird.wingPhase += dt * 16;
        sp.setFrame(Math.sin(bird.wingPhase) > 0 ? 2 : 3);
        sp.x += bird.vx * dt;
        sp.y += bird.vy * dt;
        sp.setDepth(980);
        bird.awayTimer -= dt;

        const distFromPlayer = Math.hypot(playerX - sp.x, playerY - sp.y);
        if (bird.awayTimer <= 0 && distFromPlayer > 75) {
          bird.state = 'returning';
        }
      } else {
        // Gently glide back to perch home
        const dx = bird.homeX - sp.x;
        const dy = bird.homeY - sp.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          sp.setPosition(bird.homeX, bird.homeY);
          sp.setFrame(0);
          sp.setDepth(Math.round(sp.y + 6));
          bird.state = 'perched';
        } else {
          bird.wingPhase += dt * 14;
          sp.setFrame(Math.sin(bird.wingPhase) > 0 ? 2 : 3);
          sp.setFlipX(dx < 0);
          sp.x += (dx / dist) * 44 * dt;
          sp.y += (dy / dist) * 44 * dt;
          sp.setDepth(980);
        }
      }
    }

    // Update Lake fish silhouettes
    for (const fish of this.fishes) {
      const sp = fish.sprite;
      if (!sp.active) continue;

      const t = this.elapsedSec * fish.speed + fish.phase;
      const prevX = sp.x;
      sp.x = fish.centerX + Math.cos(t) * fish.radiusX;
      sp.y = fish.centerY + Math.sin(t * 2) * fish.radiusY * 0.5;
      sp.setFlipX(sp.x < prevX);
      sp.setFrame(Math.sin(this.elapsedSec * 7 + fish.phase) > 0 ? 0 : 1);

      fish.rippleTimer -= dt;
      if (fish.rippleTimer <= 0) {
        fish.rippleTimer = 3.5 + Math.random() * 4;
        const ring = scene.add.ellipse(sp.x, sp.y, 6, 3);
        ring.setStrokeStyle(1, 0xcad8ff, 0.35);
        ring.setDepth(2);
        if (this.fishMask) {
          ring.setMask(this.fishMask);
        }
        this.objects.push(ring);
        const ripple = scene.tweens.add({
          targets: ring,
          scaleX: { from: 0.8, to: 2.2 },
          scaleY: { from: 0.8, to: 2.0 },
          alpha: { from: 0.45, to: 0 },
          duration: 1300,
          onComplete: () => {
            ring.destroy();
          },
        });
        this.tweens.push(ripple);
      }
    }
  }

  public gatherBirdsNear(scene: Phaser.Scene, targetX: number, targetY: number): void {
    for (let i = 0; i < this.birds.length; i += 1) {
      const bird = this.birds[i];
      const sp = bird.sprite;
      if (!sp.active) continue;
      const angle = (i / Math.max(1, this.birds.length)) * Math.PI * 2;
      const destX = targetX + Math.cos(angle) * (28 + (i % 2) * 14);
      const destY = targetY + Math.sin(angle) * (18 + (i % 2) * 10);
      bird.state = 'flying';
      bird.awayTimer = 2.8;
      sp.setFlipX(destX < sp.x);
      sp.setDepth(982);
      const tw = scene.tweens.add({
        targets: sp,
        x: destX,
        y: destY,
        duration: 750 + i * 90,
        ease: 'Sine.easeOut',
        onComplete: () => {
          if (sp.active) {
            sp.setFrame(0);
            sp.setDepth(Math.round(sp.y + 6));
            bird.state = 'perched';
          }
        },
      });
      this.tweens.push(tw);
    }
  }

  public destroy(): void {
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
    this.birds = [];
    this.fishes = [];

    if (this.fishMask) {
      try {
        this.fishMask.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.fishMask = null;
    }
    if (this.fishMaskGraphics) {
      try {
        this.fishMaskGraphics.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.fishMaskGraphics = null;
    }
  }
}
