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
  private activeDateObjects: Phaser.GameObjects.GameObject[] = [];
  private activeDateTweens: Phaser.Tweens.Tween[] = [];
  private activeDateTimer: Phaser.Time.TimerEvent | null = null;

  public spawnForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    unlocked: boolean
  ): void {
    this.destroy();

    const spot = getDateSpotForArea(areaId);
    if (!spot) return;

    this.spot = spot;
    this.worldX = spot.tileX * TILE_SIZE + TILE_SIZE / 2;
    this.worldY = spot.tileY * TILE_SIZE + TILE_SIZE / 2;

    if (spot.propKey === 'picnic_blanket' && scene.textures.exists(SPRITE_KEYS.picnicBlanket)) {
      const blanket = scene.add.image(this.worldX, this.worldY, SPRITE_KEYS.picnicBlanket);
      blanket.setDepth(1);
      this.objects.push(blanket);
      this.spawnSteamWisp(scene, this.worldX - 10, this.worldY + 2);
      this.spawnSteamWisp(scene, this.worldX - 3, this.worldY + 2);
    } else if (spot.propKey === 'tea_tray' && scene.textures.exists(SPRITE_KEYS.teaTray)) {
      const tray = scene.add.image(this.worldX, this.worldY, SPRITE_KEYS.teaTray);
      tray.setDepth(3);
      this.objects.push(tray);
      this.spawnSteamWisp(scene, this.worldX + 2, this.worldY - 2);
    }

    const ind = scene.add.sprite(
      this.worldX,
      this.worldY - 12,
      SPRITE_KEYS.particles,
      SPRITESHEET_FRAMES.particles.heartFrame
    );
    ind.setScale(0.68);
    ind.setTint(0xffa8c2);
    ind.setDepth(972);
    ind.setVisible(unlocked);
    ind.setAlpha(unlocked ? 0.9 : 0);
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

  public startDateHearts(
    scene: Phaser.Scene,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null,
    originOverride?: { x: number; y: number }
  ): void {
    this.stopDateHearts();
    const ox = originOverride?.x ?? this.worldX;
    const oy = originOverride?.y ?? this.worldY;

    // Gentle cozy breathing/sway choreography so characters feel alive during dates!
    if (boy && boy.active) {
      const swayB = scene.tweens.add({
        targets: boy,
        scaleY: { from: 1, to: 1.04 },
        y: { from: boy.y, to: boy.y - 1.2 },
        duration: 1300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeDateTweens.push(swayB);
    }
    if (girl && girl.active) {
      const swayG = scene.tweens.add({
        targets: girl,
        scaleY: { from: 1, to: 1.04 },
        y: { from: girl.y, to: girl.y - 1.2 },
        duration: 1300,
        delay: 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeDateTweens.push(swayG);
    }

    const spawn = () => {
      const hx = ox + (Math.random() - 0.5) * 32;
      const hy = oy - 10;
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
      this.activeDateObjects.push(h);

      scene.tweens.add({
        targets: h,
        y: hy - 26,
        alpha: 0,
        scale: 0.82,
        duration: 1400,
        ease: 'Sine.easeOut',
        onComplete: () => {
          h.destroy();
          this.activeDateObjects = this.activeDateObjects.filter((i) => i !== h);
        },
      });
    };

    spawn();
    this.activeDateTimer = scene.time.addEvent({
      delay: 620,
      loop: true,
      callback: spawn,
    });
  }

  public playDateAction(
    scene: Phaser.Scene,
    actionId: string,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null,
    originOverride?: { x: number; y: number }
  ): void {
    if (!this.spot) return;
    const cx = originOverride?.x ?? this.worldX;
    const cy = originOverride?.y ?? this.worldY;

    // Cute synchronized happy hop for any action
    const hopActor = (actor: Phaser.GameObjects.Sprite | null, dx = 0) => {
      if (!actor || !actor.active) return;
      const baseY = actor.y;
      scene.tweens.add({
        targets: actor,
        x: actor.x + dx,
        y: baseY - 5,
        duration: 170,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    };

    const spawnBurst = (count: number, tints: number[], spread = 26) => {
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        const p = scene.add.sprite(
          cx,
          cy - 10,
          SPRITE_KEYS.particles,
          i % 2 === 0
            ? SPRITESHEET_FRAMES.particles.heartFrame
            : SPRITESHEET_FRAMES.particles.sparkleFrame
        );
        p.setDepth(996);
        p.setScale(0.65);
        p.setTint(tints[i % tints.length]);
        this.activeDateObjects.push(p);
        scene.tweens.add({
          targets: p,
          x: cx + Math.cos(angle) * spread,
          y: cy - 12 + Math.sin(angle) * (spread * 0.7) - 8,
          alpha: 0,
          scale: 0.9,
          duration: 850 + i * 25,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            p.destroy();
            this.activeDateObjects = this.activeDateObjects.filter((o) => o !== p);
          },
        });
      }
    };

    switch (actionId) {
      case 'sip_tea': {
        hopActor(boy, 4);
        hopActor(girl, -4);
        // Warm golden tea-steam bloom halo behind the couple
        const teaGlow = scene.add.circle(cx, cy - 10, 26, 0xffe49e, 0.24);
        teaGlow.setBlendMode(Phaser.BlendModes.ADD);
        teaGlow.setDepth(994);
        this.activeDateObjects.push(teaGlow);
        scene.tweens.add({
          targets: teaGlow,
          scale: { from: 0.7, to: 1.45 },
          alpha: 0,
          duration: 1100,
          ease: 'Sine.easeOut',
          onComplete: () => {
            teaGlow.destroy();
            this.activeDateObjects = this.activeDateObjects.filter((o) => o !== teaGlow);
          },
        });
        spawnBurst(12, [0xffe8a6, 0xfff5d6, 0xf5a6be], 26);
        break;
      }

      case 'share_cupcake': {
        hopActor(boy, 3);
        hopActor(girl, -3);
        spawnBurst(12, [0xf59bb6, 0xd8c8f0, 0xffe8a6], 28);
        break;
      }

      case 'hold_hands':
      case 'cuddle': {
        if (boy && boy.active && girl && girl.active) {
          const midX = (boy.x + girl.x) / 2;
          const targetGap = 7;
          scene.tweens.add({
            targets: boy,
            x: midX - targetGap,
            duration: 360,
            ease: 'Sine.easeOut',
          });
          scene.tweens.add({
            targets: girl,
            x: midX + targetGap,
            duration: 360,
            ease: 'Sine.easeOut',
          });
        }
        // Big glowing heart rising right between the couple!
        const bigHeart = scene.add.sprite(
          cx,
          cy - 14,
          SPRITE_KEYS.particles,
          SPRITESHEET_FRAMES.particles.heartFrame
        );
        bigHeart.setDepth(998);
        bigHeart.setScale(0.35);
        bigHeart.setTint(0xff8fad);
        this.activeDateObjects.push(bigHeart);
        scene.tweens.add({
          targets: bigHeart,
          y: cy - 36,
          scale: 1.45,
          alpha: 0,
          duration: 1300,
          ease: 'Back.easeOut',
          onComplete: () => {
            bigHeart.destroy();
            this.activeDateObjects = this.activeDateObjects.filter((o) => o !== bigHeart);
          },
        });
        spawnBurst(8, [0xffa8c2, 0xf5d8db], 24);
        break;
      }

      case 'butterflies': {
        hopActor(boy, 0);
        hopActor(girl, 0);
        const tints = [0xf5d8db, 0xffe89e, 0xd8c8f0, 0xc9dcff];
        for (let i = 0; i < 4; i += 1) {
          const ang0 = (i / 4) * Math.PI * 2;
          const bf = scene.add.image(
            cx + Math.cos(ang0) * 42,
            cy + Math.sin(ang0) * 28,
            SPRITE_KEYS.butterfly
          );
          bf.setTint(tints[i]);
          bf.setDepth(997);
          this.activeDateObjects.push(bf);
          scene.tweens.add({
            targets: bf,
            x: cx + Math.cos(ang0 + Math.PI * 1.4) * 14,
            y: cy - 22 - i * 4,
            alpha: { from: 1, to: 0 },
            duration: 1700 + i * 160,
            ease: 'Sine.easeInOut',
            onComplete: () => {
              bf.destroy();
              this.activeDateObjects = this.activeDateObjects.filter((o) => o !== bf);
            },
          });
        }
        break;
      }

      case 'make_wish': {
        hopActor(boy, 0);
        hopActor(girl, 0);
        spawnBurst(14, [0xfff0b3, 0xd8b7d8, 0xcad8ff], 36);
        break;
      }

      case 'release_lantern': {
        hopActor(boy, 0);
        hopActor(girl, 0);
        spawnBurst(10, [0xffdf8f, 0xfff4c2, 0xffb870], 26);
        break;
      }

      case 'play_music': {
        hopActor(boy, 1);
        hopActor(girl, -1);
        spawnBurst(8, [0xffe8a6, 0xf5a6be, 0xd8c8f0], 24);
        break;
      }

      case 'blow_dandelions': {
        hopActor(boy, 2);
        hopActor(girl, 2);
        spawnBurst(8, [0xfffdf5, 0xffe8a6], 22);
        break;
      }

      case 'light_lanterns': {
        hopActor(boy, 0);
        hopActor(girl, 0);
        spawnBurst(12, [0xffcf78, 0xffe8a6, 0xffb8ce], 30);
        break;
      }

      case 'petal_shower': {
        hopActor(boy, 2);
        hopActor(girl, -2);
        // Dreamy lavender-rose fairy-light bloom swelling across the garden bench!
        const bloom = scene.add.circle(cx, cy - 14, 42, 0xf5b6cc, 0.2);
        bloom.setBlendMode(Phaser.BlendModes.ADD);
        bloom.setDepth(994);
        this.activeDateObjects.push(bloom);
        scene.tweens.add({
          targets: bloom,
          scale: { from: 0.65, to: 1.6 },
          alpha: 0,
          duration: 1600,
          ease: 'Sine.easeOut',
          onComplete: () => {
            bloom.destroy();
            this.activeDateObjects = this.activeDateObjects.filter((o) => o !== bloom);
          },
        });
        const tints = [0xfff0f4, 0xe8afc0, 0xf5d8db, 0xb8a9d6];
        for (let i = 0; i < 36; i += 1) {
          const px = cx + (Math.random() - 0.5) * 140;
          const py = cy - 76 - Math.random() * 28;
          const petal = scene.add.sprite(
            px,
            py,
            SPRITE_KEYS.particles,
            SPRITESHEET_FRAMES.particles.petalFrame
          );
          petal.setDepth(997);
          petal.setScale(0.58 + Math.random() * 0.28);
          petal.setTint(tints[i % tints.length]);
          this.activeDateObjects.push(petal);
          scene.tweens.add({
            targets: petal,
            x: px + (Math.random() - 0.2) * 38,
            y: cy + 34 + Math.random() * 14,
            rotation: Math.PI * 2,
            alpha: { from: 0.95, to: 0 },
            duration: 1600 + Math.random() * 800,
            delay: i * 32,
            ease: 'Sine.easeInOut',
            onComplete: () => {
              petal.destroy();
              this.activeDateObjects = this.activeDateObjects.filter((o) => o !== petal);
            },
          });
        }
        break;
      }
    }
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
    for (const tw of this.activeDateTweens) {
      try {
        tw.stop();
        tw.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeDateTweens = [];

    for (const o of this.activeDateObjects) {
      try {
        o.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeDateObjects = [];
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
