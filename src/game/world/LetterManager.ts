import Phaser from 'phaser';
import { getLettersForArea, type LetterDefinition } from '../../data/letters.ts';
import { TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITESHEET_FRAMES, SPRITE_KEYS } from '../assets/assetConfig.ts';

export const LETTER_PROXIMITY_RADIUS_PX = 28;

const LETTER_GLOW_KEY = 'alwcy_letter_glow_halo';

function ensureLetterGlowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(LETTER_GLOW_KEY)) return;
  const size = 48;
  const tex = scene.textures.createCanvas(LETTER_GLOW_KEY, size, size);
  if (!tex) return;
  const ctx = tex.getContext();
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 224, 232, 0.92)');
  grad.addColorStop(0.45, 'rgba(255, 188, 206, 0.42)');
  grad.addColorStop(1.0, 'rgba(255, 188, 206, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
}

export interface LetterRuntime {
  def: LetterDefinition;
  x: number;
  y: number;
  collected: boolean;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  glow: Phaser.GameObjects.Image;
  indicator: Phaser.GameObjects.Sprite;
}

export class LetterManager {
  private letters: LetterRuntime[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private nearbyLetterId: number | null = null;

  public spawnForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    collectedIds: ReadonlySet<number>
  ): void {
    this.destroy();
    ensureLetterGlowTexture(scene);

    const defs = getLettersForArea(areaId);
    for (const def of defs) {
      const x = def.tileX * TILE_SIZE + TILE_SIZE / 2;
      const y = def.tileY * TILE_SIZE + TILE_SIZE / 2;
      const collected = collectedIds.has(def.id);

      const isHidden = Boolean(def.hiddenLabel);

      // Soft pulsing glow halo underneath uncollected letters / hidden furniture spots
      const glow = scene.add.image(x, y, LETTER_GLOW_KEY);
      glow.setDisplaySize(isHidden ? 20 : 28, isHidden ? 20 : 28);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(Math.round(y + 18));
      glow.setAlpha(collected ? 0 : isHidden ? 0.32 : 0.42);
      glow.setVisible(!collected);

      const glowPulse = scene.tweens.add({
        targets: glow,
        alpha: { from: isHidden ? 0.12 : 0.24, to: isHidden ? 0.42 : 0.56 },
        scaleX: { from: glow.scaleX * 0.9, to: glow.scaleX * 1.18 },
        scaleY: { from: glow.scaleY * 0.9, to: glow.scaleY * 1.18 },
        duration: 1200 + (def.id % 4) * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(glowPulse);

      // Ground contact shadow beneath visible outdoor envelopes only
      const shadow = scene.add.ellipse(x, y + 6, 12, 4, 0x261620, isHidden ? 0 : 0.34);
      shadow.setDepth(Math.round(y + 3));
      shadow.setVisible(!isHidden);

      const sprite = scene.add.sprite(
        x,
        y,
        SPRITE_KEYS.letter,
        collected
          ? SPRITESHEET_FRAMES.letter.collectedFrame
          : SPRITESHEET_FRAMES.letter.uncollectedFrame
      );
      sprite.setDepth(Math.round(y + 6));
      sprite.setVisible(!isHidden);

      const bob = scene.tweens.add({
        targets: sprite,
        y: { from: y - 1.5, to: y + 1.5 },
        duration: 1300 + (def.id % 5) * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(bob);

      const indicator = scene.add.sprite(
        x,
        isHidden ? y - 6 : y - 12,
        SPRITE_KEYS.particles,
        isHidden
          ? SPRITESHEET_FRAMES.particles.sparkleFrame
          : collected
            ? SPRITESHEET_FRAMES.particles.sparkleFrame
            : SPRITESHEET_FRAMES.particles.alertFrame
      );
      indicator.setDepth(Math.round(y + 24));
      indicator.setScale(isHidden ? 0.62 : collected ? 0.65 : 0.78);
      indicator.setTint(isHidden ? 0xffe89e : 0xffffff);
      indicator.setAlpha(collected ? 0 : 0.95);
      indicator.setVisible(!collected);

      const floatTween = scene.tweens.add({
        targets: indicator,
        y: { from: y - 13.5, to: y - 10 },
        duration: 850,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(floatTween);

      this.letters.push({
        def,
        x,
        y,
        collected,
        sprite,
        shadow,
        glow,
        indicator,
      });
    }
  }

  public findNearestWithinRadius(
    px: number,
    py: number,
    radius = LETTER_PROXIMITY_RADIUS_PX
  ): LetterRuntime | null {
    let nearest: LetterRuntime | null = null;
    let bestDist = radius;

    for (const entry of this.letters) {
      const dist = Phaser.Math.Distance.Between(px, py, entry.x, entry.y);
      if (dist <= bestDist) {
        bestDist = dist;
        nearest = entry;
      }
    }

    const newNearbyId = nearest ? nearest.def.id : null;
    if (newNearbyId !== this.nearbyLetterId) {
      this.nearbyLetterId = newNearbyId;
    }

    for (const entry of this.letters) {
      const isNearby = entry.def.id === newNearbyId;
      if (isNearby) {
        entry.indicator.setVisible(true);
        entry.indicator.setAlpha(1);
        entry.indicator.setScale(0.9);
      } else if (entry.collected) {
        entry.indicator.setVisible(false);
        entry.indicator.setAlpha(0);
      } else {
        entry.indicator.setVisible(true);
        entry.indicator.setAlpha(0.88);
        entry.indicator.setScale(0.76);
      }
    }

    return nearest;
  }

  public markCollected(letterId: number): void {
    const entry = this.letters.find((item) => item.def.id === letterId);
    if (!entry) return;

    entry.collected = true;
    entry.sprite.setFrame(SPRITESHEET_FRAMES.letter.collectedFrame);
    entry.glow.setVisible(false);
    entry.glow.setAlpha(0);
    entry.indicator.setFrame(SPRITESHEET_FRAMES.particles.sparkleFrame);
    const isNearby = entry.def.id === this.nearbyLetterId;
    entry.indicator.setVisible(isNearby);
    entry.indicator.setAlpha(isNearby ? 1 : 0);
    entry.indicator.setScale(isNearby ? 0.9 : 0.65);
  }

  public getDiagnosticLetters(): Array<{ id: number; x: number; y: number; collected: boolean }> {
    return this.letters.map((entry) => ({
      id: entry.def.id,
      x: entry.x,
      y: entry.y,
      collected: entry.collected,
    }));
  }

  public getLetterPosition(letterId: number): { x: number; y: number } | null {
    const entry = this.letters.find((item) => item.def.id === letterId);
    if (!entry) return null;
    return { x: entry.x, y: entry.y };
  }

  public playOpenBurst(scene: Phaser.Scene, letterId: number): void {
    const entry = this.letters.find((item) => item.def.id === letterId);
    if (!entry) return;

    // Cute pop on the world envelope sprite
    const pop = scene.tweens.add({
      targets: entry.sprite,
      scaleX: { from: 1.28, to: 1 },
      scaleY: { from: 0.85, to: 1 },
      duration: 240,
      ease: 'Back.easeOut',
    });
    this.tweens.push(pop);

    // 4 tiny floating heart/sparkle particles bursting out of the mail sprite
    for (let i = 0; i < 4; i += 1) {
      const angle = (-Math.PI * 0.85) + (i / 3) * (Math.PI * 0.7);
      const p = scene.add.sprite(
        entry.x,
        entry.y - 2,
        SPRITE_KEYS.particles,
        i % 2 === 0
          ? SPRITESHEET_FRAMES.particles.heartFrame
          : SPRITESHEET_FRAMES.particles.sparkleFrame
      );
      p.setDepth(995);
      p.setScale(0.5);
      p.setTint(i % 2 === 0 ? 0xf5a6be : 0xffe8a6);
      scene.tweens.add({
        targets: p,
        x: entry.x + Math.cos(angle) * 18,
        y: entry.y + Math.sin(angle) * 18 - 6,
        alpha: 0,
        scale: 0.25,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  public destroy(): void {
    for (const tween of this.tweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore tween cleanup errors.
      }
    }
    this.tweens = [];

    for (const entry of this.letters) {
      for (const obj of [entry.sprite, entry.shadow, entry.glow, entry.indicator]) {
        try {
          obj.destroy();
        } catch {
          // Ignore cleanup errors.
        }
      }
    }
    this.letters = [];
    this.nearbyLetterId = null;
  }
}
