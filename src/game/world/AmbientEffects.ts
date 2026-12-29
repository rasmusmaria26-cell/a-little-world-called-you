import Phaser from 'phaser';
import { AREAS } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITESHEET_FRAMES, SPRITE_KEYS } from '../assets/assetConfig.ts';
import type { AreaMapDefinition } from './types.ts';

const LIGHT_HALO_KEY = 'alwcy_radial_light_halo';

function ensureRadialLightTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(LIGHT_HALO_KEY)) return;
  const size = 128;
  const tex = scene.textures.createCanvas(LIGHT_HALO_KEY, size, size);
  if (!tex) return;
  const ctx = tex.getContext();
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 240, 200, 0.85)');
  grad.addColorStop(0.32, 'rgba(255, 218, 165, 0.35)');
  grad.addColorStop(0.68, 'rgba(255, 196, 150, 0.10)');
  grad.addColorStop(1.0, 'rgba(255, 196, 150, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
}

export class AmbientEffects {
  private emitters: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private sprites: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];

  private addSoftLight(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    tint: number,
    baseAlpha: number,
    pulseAmount = 0.04,
    depth = 4
  ): void {
    ensureRadialLightTexture(scene);
    const halo = scene.add.image(x, y, LIGHT_HALO_KEY);
    halo.setDisplaySize(radius * 2, radius * 2);
    halo.setTint(tint);
    halo.setAlpha(baseAlpha);
    halo.setBlendMode(Phaser.BlendModes.ADD);
    halo.setDepth(depth);
    this.sprites.push(halo);

    if (pulseAmount > 0) {
      const pulse = scene.tweens.add({
        targets: halo,
        alpha: {
          from: Math.max(0, baseAlpha - pulseAmount),
          to: Math.min(1, baseAlpha + pulseAmount),
        },
        scaleX: { from: halo.scaleX * 0.96, to: halo.scaleX * 1.05 },
        scaleY: { from: halo.scaleY * 0.96, to: halo.scaleY * 1.05 },
        duration: 1900 + Math.floor(Math.random() * 800),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(pulse);
    }
  }

  private addFairyLightString(
    scene: Phaser.Scene,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    sag: number,
    bulbCount: number
  ): void {
    const wire = scene.add.graphics();
    wire.lineStyle(1, 0x3b2a36, 0.55);
    wire.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
      if (i === 0) wire.moveTo(x, y);
      else wire.lineTo(x, y);
    }
    wire.strokePath();
    wire.setDepth(953);
    this.sprites.push(wire);

    for (let i = 1; i < bulbCount; i += 1) {
      const t = i / bulbCount;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;

      const tint = i % 3 === 0 ? 0xffd18a : i % 3 === 1 ? 0xffe8b0 : 0xffbfd4;
      const bulb = scene.add.circle(x, y + 1, 1.4, tint, 0.95);
      bulb.setDepth(954);
      this.sprites.push(bulb);

      const glow = scene.add.image(x, y + 1, LIGHT_HALO_KEY);
      glow.setDisplaySize(18, 18);
      glow.setTint(tint);
      glow.setAlpha(0.22);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(953);
      this.sprites.push(glow);

      const twinkle = scene.tweens.add({
        targets: glow,
        alpha: { from: 0.1, to: 0.28 },
        duration: 1300 + (i % 4) * 320,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(twinkle);
    }
  }

  public buildForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition
  ): void {
    this.destroy();
    ensureRadialLightTexture(scene);

    const area = AREAS[areaId];
    const width = area.widthPx;
    const height = area.heightPx;

    // Ground-level lantern/window halos strictly BELOW players/trees/gifts (depth 4)
    // so characters & focal props never get washed out!
    if (mapDef.lanternLights && mapDef.lanternLights.length > 0) {
      for (const light of mapDef.lanternLights) {
        // Skip huge stacked center light on garden tree so hero sakura & gift stay crisp
        if (areaId === 'garden' && light.radius > 50) continue;

        this.addSoftLight(
          scene,
          light.x,
          light.y,
          light.radius * 0.95,
          areaId === 'garden' ? 0xffcf88 : light.color,
          areaId === 'lake' ? 0.28 : areaId === 'garden' ? 0.22 : 0.16,
          0.05,
          4
        );
      }
    }

    switch (areaId) {
      case 'bedroom': {
        // Subtle warm sunlight beams streaming from both north windows (kept light & below characters!)
        const beamPositions = [5.5 * 16 + 8, 17.5 * 16 + 8];
        for (const bx of beamPositions) {
          const beam = scene.add.polygon(
            bx,
            56,
            [-14, -40, 14, -40, 44, 54, -6, 54],
            0xffeab8,
            0.09
          );
          beam.setBlendMode(Phaser.BlendModes.ADD);
          beam.setDepth(4);
          this.sprites.push(beam);

          const beamPulse = scene.tweens.add({
            targets: beam,
            alpha: { from: 0.05, to: 0.11 },
            duration: 3400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.tweens.push(beamPulse);
        }

        // Gentle floating dust motes caught in the sunbeams
        const dust = scene.add.particles(0, 0, SPRITE_KEYS.particles, {
          frame: SPRITESHEET_FRAMES.particles.sparkleFrame,
          x: { min: 24, max: width - 24 },
          y: { min: 24, max: height - 24 },
          lifespan: 4400,
          speedX: { min: -4, max: 5 },
          speedY: { min: -6, max: -1 },
          scale: { start: 0.34, end: 0.14 },
          alpha: { start: 0.0, end: 0.48 },
          tint: [0xfff0c2, 0xe8cfa7],
          frequency: 360,
          quantity: 1,
          maxParticles: 22,
        });
        dust.setBlendMode(Phaser.BlendModes.ADD);
        dust.setDepth(960);
        this.emitters.push(dust);
        break;
      }

      case 'meadow': {
        // Gentle golden-hour rays laid cleanly along the meadow floor
        const rays = [120, 320, 520];
        for (const rx of rays) {
          const ray = scene.add.polygon(
            rx,
            height / 2,
            [-28, -height / 2, 28, -height / 2, 98, height / 2, 26, height / 2],
            0xfff0bd,
            0.045
          );
          ray.setBlendMode(Phaser.BlendModes.ADD);
          ray.setDepth(4);
          this.sprites.push(ray);
        }

        const pollen = scene.add.particles(0, 0, SPRITE_KEYS.particles, {
          frame: SPRITESHEET_FRAMES.particles.petalFrame,
          x: { min: 16, max: width - 16 },
          y: { min: 16, max: height - 16 },
          lifespan: 5000,
          speedX: { min: 5, max: 14 },
          speedY: { min: -4, max: 6 },
          scale: { start: 0.45, end: 0.2 },
          alpha: { start: 0.65, end: 0 },
          tint: [0xf5d8db, 0xffe68c, 0xc6d8a7],
          frequency: 280,
          quantity: 1,
          maxParticles: 30,
        });
        pollen.setDepth(960);
        this.emitters.push(pollen);

        // Animated colorful butterflies fluttering over flower clearings
        const butterflySpots = [
          { x: 140, y: 120, tint: 0xf5d8db },
          { x: 290, y: 170, tint: 0xffe89e },
          { x: 430, y: 270, tint: 0xd8c8f0 },
          { x: 510, y: 130, tint: 0xe8afc0 },
          { x: 210, y: 310, tint: 0xfff5d6 },
          { x: 460, y: 95, tint: 0xf5d8db },
          { x: 355, y: 225, tint: 0xffe0b5 },
          { x: 112, y: 255, tint: 0xc9dcff },
        ];
        for (const spot of butterflySpots) {
          const bf = scene.add.image(spot.x, spot.y, SPRITE_KEYS.butterfly);
          bf.setTint(spot.tint);
          bf.setDepth(970);
          this.sprites.push(bf);

          const drift = scene.tweens.add({
            targets: bf,
            x: { from: spot.x - 20, to: spot.x + 20 },
            y: { from: spot.y - 12, to: spot.y + 12 },
            duration: 2400 + Math.floor(Math.random() * 900),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          const flutter = scene.tweens.add({
            targets: bf,
            scaleX: { from: 1, to: 0.45 },
            duration: 165,
            yoyo: true,
            repeat: -1,
          });
          this.tweens.push(drift, flutter);
        }
        break;
      }

      case 'lake': {
        // Deep moonlight atmosphere overlay (#1A2642)
        const nightTint = scene.add.rectangle(
          width / 2,
          height / 2,
          width,
          height,
          0x1a2642,
          0.22
        );
        nightTint.setDepth(940);
        this.sprites.push(nightTint);

        // Soft moon reflection pools strictly on the water layer (depth 3)
        this.addSoftLight(scene, 21.5 * 16, 6 * 16, 64, 0xcad8ff, 0.2, 0.04, 3);
        this.addSoftLight(scene, 21.5 * 16, 19 * 16, 60, 0xd8b7d8, 0.16, 0.04, 3);

        const fireflies = scene.add.particles(0, 0, SPRITE_KEYS.particles, {
          frame: SPRITESHEET_FRAMES.particles.sparkleFrame,
          x: { min: 24, max: width - 24 },
          y: { min: 24, max: height - 24 },
          lifespan: 3800,
          speedX: { min: -8, max: 8 },
          speedY: { min: -8, max: 8 },
          scale: { start: 0.52, end: 0.2 },
          alpha: { start: 0.92, end: 0 },
          tint: [0xfff0b3, 0xd8b7d8, 0x899bc7],
          frequency: 170,
          quantity: 1,
          maxParticles: 40,
        });
        fireflies.setBlendMode(Phaser.BlendModes.ADD);
        fireflies.setDepth(965);
        this.emitters.push(fireflies);
        break;
      }

      case 'garden': {
        // Rich twilight-indigo romantic dusk wash so sakura tree, lanterns & gift POP!
        const duskWash = scene.add.rectangle(
          width / 2,
          height / 2,
          width,
          height,
          0x241936,
          0.24
        );
        duskWash.setDepth(940);
        this.sprites.push(duskWash);

        // Subtle warm ground halo strictly BELOW the gift & characters (depth 4)
        this.addSoftLight(scene, 288, 152, 46, 0xffd08c, 0.2, 0.04, 4);

        // Cozy draped fairy light strings (south entrance & upper flanks, keeping gift box clear!)
        this.addFairyLightString(scene, 13 * 16 + 8, 8 * 16 + 6, 16 * 16 + 10, 7 * 16 + 8, 8, 5);
        this.addFairyLightString(scene, 19 * 16 + 6, 7 * 16 + 8, 22 * 16 + 8, 8 * 16 + 6, 8, 5);
        this.addFairyLightString(scene, 15 * 16 + 8, 19 * 16 + 6, 20 * 16 + 8, 19 * 16 + 6, 10, 6);

        const petals = scene.add.particles(0, 0, SPRITE_KEYS.particles, {
          frame: SPRITESHEET_FRAMES.particles.petalFrame,
          x: { min: 0, max: width },
          y: { min: -8, max: height * 0.72 },
          lifespan: 5400,
          speedX: { min: -12, max: 14 },
          speedY: { min: 10, max: 22 },
          rotate: { min: 0, max: 360 },
          scale: { start: 0.6, end: 0.34 },
          alpha: { start: 0.85, end: 0 },
          tint: [0xfff0f4, 0xe8afc0, 0xf5d8db, 0xb8a9d6],
          frequency: 145,
          quantity: 1,
          maxParticles: 48,
        });
        petals.setDepth(965);
        this.emitters.push(petals);

        const treeGlow = scene.add.particles(288, 118, SPRITE_KEYS.particles, {
          frame: SPRITESHEET_FRAMES.particles.sparkleFrame,
          x: { min: -46, max: 46 },
          y: { min: -34, max: 28 },
          lifespan: 2500,
          speedY: { min: -8, max: -2 },
          scale: { start: 0.42, end: 0.12 },
          alpha: { start: 0.85, end: 0 },
          tint: [0xffe7a8, 0xf5d8db, 0xb8a9d6],
          frequency: 290,
          quantity: 1,
          maxParticles: 20,
        });
        treeGlow.setBlendMode(Phaser.BlendModes.ADD);
        treeGlow.setDepth(966);
        this.emitters.push(treeGlow);
        break;
      }
    }
  }

  public getActiveEmitterCount(): number {
    return this.emitters.length;
  }

  public destroy(): void {
    for (const emitter of this.emitters) {
      try {
        emitter.stop();
        emitter.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.emitters = [];

    for (const tween of this.tweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tweens = [];

    for (const sprite of this.sprites) {
      try {
        sprite.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.sprites = [];
  }
}
