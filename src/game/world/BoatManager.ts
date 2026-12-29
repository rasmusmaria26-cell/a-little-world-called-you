import Phaser from 'phaser';
import { audioManager } from '../../audio/AudioManager.ts';

const BOAT_BACK_KEY = 'pixel_rowboat_back';
const BOAT_FRONT_KEY = 'pixel_rowboat_front';
const LILY_PAD_KEY = 'pixel_lily_pad';
const SKY_LANTERN_KEY = 'pixel_sky_lantern';

export const BOAT_DOCK_WORLD = { x: 266, y: 156 };
export const BOAT_CENTER_WORLD = { x: 344, y: 156 };
export const BOAT_SHORE_EXIT_WORLD = { x: 232, y: 152 };

/**
 * Manages the cute 8-bit wooden rowboat for the Moonlight Lake date:
 * - Layered back hull (depth 8) + riders seated inside (depth 10) + front gunwale rim & bow lantern (depth 14)
 * - Larger 64x30 pixel-art boat (scale 1.25 -> ~80x38px) so it is clearly visible and unmistakable!
 * - Smoothly sails boy & girl to the center of the upper lake with water-wake ripples
 * - Supports cozy bobbing, gentle "Hold Hands" rocking, and "Release Lantern" floating sky lanterns
 */
export class BoatManager {
  private boatBack: Phaser.GameObjects.Image | null = null;
  private boatFront: Phaser.GameObjects.Image | null = null;
  private oarLeft: Phaser.GameObjects.Rectangle | null = null;
  private oarRight: Phaser.GameObjects.Rectangle | null = null;
  private lanternGlow: Phaser.GameObjects.Arc | null = null;
  private fireflies: Phaser.GameObjects.Arc[] = [];
  private lilyPads: Phaser.GameObjects.Image[] = [];
  private bobTween: Phaser.Tweens.Tween | null = null;
  private glowTween: Phaser.Tweens.Tween | null = null;
  private sailTween: Phaser.Tweens.Tween | null = null;
  private rowTween: Phaser.Tweens.Tween | null = null;
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private wakeTimer: Phaser.Time.TimerEvent | null = null;
  private tempObjects: Phaser.GameObjects.GameObject[] = [];
  private isDocked = true;
  private isSailing = false;

  public spawn(scene: Phaser.Scene): void {
    this.destroy();
    this.ensureTextures(scene);

    const boatBack = scene.add.image(BOAT_DOCK_WORLD.x, BOAT_DOCK_WORLD.y, BOAT_BACK_KEY);
    boatBack.setOrigin(0.5, 0.5);
    boatBack.setScale(1.22);
    boatBack.setDepth(8);
    this.boatBack = boatBack;

    const boatFront = scene.add.image(BOAT_DOCK_WORLD.x, BOAT_DOCK_WORLD.y, BOAT_FRONT_KEY);
    boatFront.setOrigin(0.5, 0.5);
    boatFront.setScale(1.22);
    boatFront.setDepth(14);
    this.boatFront = boatFront;

    this.isDocked = true;
    this.isSailing = false;

    const glow = scene.add.circle(BOAT_DOCK_WORLD.x + 34, BOAT_DOCK_WORLD.y - 8, 17, 0xffd58a, 0.28);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    glow.setDepth(16);
    this.lanternGlow = glow;

    // Animated left & right wooden oars resting along the boat sides
    const oarL = scene.add.rectangle(BOAT_DOCK_WORLD.x - 8, BOAT_DOCK_WORLD.y + 8, 16, 2.5, 0xc9986e, 1);
    oarL.setOrigin(0.15, 0.5);
    oarL.setStrokeStyle(0.8, 0x3b231a, 1);
    oarL.setRotation(0.35);
    oarL.setDepth(15);
    this.oarLeft = oarL;

    const oarR = scene.add.rectangle(BOAT_DOCK_WORLD.x + 8, BOAT_DOCK_WORLD.y + 8, 16, 2.5, 0xc9986e, 1);
    oarR.setOrigin(0.85, 0.5);
    oarR.setStrokeStyle(0.8, 0x3b231a, 1);
    oarR.setRotation(-0.35);
    oarR.setDepth(15);
    this.oarRight = oarR;

    // Cozy floating lily pads & tiny lotus blossoms along the upper lake
    const lilyCoords: Array<[number, number, number]> = [
      [278, 72, 1.0],
      [294, 62, 0.85],
      [398, 78, 1.05],
      [412, 92, 0.85],
      [286, 178, 0.95],
      [404, 172, 1.0],
      [314, 108, 0.75],
    ];
    for (const [lx, ly, ls] of lilyCoords) {
      const pad = scene.add.image(lx, ly, LILY_PAD_KEY);
      pad.setScale(ls);
      pad.setDepth(3);
      pad.setAlpha(0.92);
      this.lilyPads.push(pad);
      this.ambientTweens.push(
        scene.tweens.add({
          targets: pad,
          y: { from: ly - 0.8, to: ly + 0.8 },
          duration: 2100 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // Soft warm fireflies curling around the bow lantern
    for (let i = 0; i < 6; i += 1) {
      const ff = scene.add.circle(
        BOAT_DOCK_WORLD.x + 28 + (Math.random() - 0.5) * 28,
        BOAT_DOCK_WORLD.y - 12 + (Math.random() - 0.5) * 20,
        1.5,
        i % 2 === 0 ? 0xffe89e : 0xf5d8ff,
        0.75
      );
      ff.setBlendMode(Phaser.BlendModes.ADD);
      ff.setDepth(17);
      this.fireflies.push(ff);
      this.ambientTweens.push(
        scene.tweens.add({
          targets: ff,
          alpha: { from: 0.15, to: 0.95 },
          duration: 950 + i * 210,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    this.bobTween = scene.tweens.add({
      targets: [boatBack, boatFront],
      y: { from: BOAT_DOCK_WORLD.y - 1.2, to: BOAT_DOCK_WORLD.y + 1.4 },
      duration: 1850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.lanternGlow && this.boatBack) {
          this.lanternGlow.setPosition(this.boatBack.x + 34, this.boatBack.y - 8);
        }
      },
    });

    this.glowTween = scene.tweens.add({
      targets: glow,
      alpha: { from: 0.18, to: 0.38 },
      scale: { from: 0.92, to: 1.18 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  public getPosition(): { x: number; y: number } {
    if (!this.boatBack) return { ...BOAT_DOCK_WORLD };
    return { x: this.boatBack.x, y: this.boatBack.y };
  }

  private placeBoatAndRiders(
    bx: number,
    by: number,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null
  ): void {
    this.boatBack?.setX(bx);
    this.boatFront?.setX(bx);
    if (boy && boy.active) {
      boy.setPosition(bx - 10, by - 5);
      boy.setDepth(10);
    }
    if (girl && girl.active) {
      girl.setPosition(bx + 10, by - 5);
      girl.setDepth(10);
    }
    if (this.lanternGlow) {
      this.lanternGlow.setPosition(bx + 34, by - 8);
    }
    this.oarLeft?.setPosition(bx - 8, by + 8);
    this.oarRight?.setPosition(bx + 8, by + 8);
    for (let i = 0; i < this.fireflies.length; i += 1) {
      const ff = this.fireflies[i];
      const t = performance.now() * 0.0015 + i * 1.1;
      ff.setPosition(
        bx + 30 + Math.cos(t) * (10 + (i % 3) * 7),
        by - 10 + Math.sin(t * 1.4) * (6 + (i % 2) * 5)
      );
    }
  }

  public sailToCenter(
    scene: Phaser.Scene,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null,
    onArrive?: () => void
  ): void {
    if (!this.boatBack || !this.boatFront) {
      onArrive?.();
      return;
    }

    this.stopSail();
    this.isDocked = false;
    this.isSailing = true;

    this.placeBoatAndRiders(this.boatBack.x, this.boatBack.y, boy, girl);

    // Subtle trailing water-wake ripples + gentle oar-splash SFX while sailing
    this.wakeTimer = scene.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        if (!this.boatBack || !this.isSailing) return;
        this.spawnWakeRipple(scene, this.boatBack.x - 32, this.boatBack.y + 8);
        audioManager.playSfx('sfx_water_splash');
      },
    });
    this.startRowing(scene);

    this.sailTween = scene.tweens.add({
      targets: [this.boatBack, this.boatFront],
      x: BOAT_CENTER_WORLD.x,
      duration: 2100,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (!this.boatBack) return;
        this.placeBoatAndRiders(this.boatBack.x, this.boatBack.y, boy, girl);
      },
      onComplete: () => {
        this.isSailing = false;
        this.stopWakeTimer();
        if (this.boatBack) {
          this.placeBoatAndRiders(this.boatBack.x, this.boatBack.y, boy, girl);
        }
        onArrive?.();
      },
    });
  }

  public sailBackToDock(
    scene: Phaser.Scene,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null,
    onArrive?: () => void
  ): void {
    if (!this.boatBack || !this.boatFront) {
      onArrive?.();
      return;
    }

    this.stopSail();
    this.isSailing = true;

    this.wakeTimer = scene.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        if (!this.boatBack || !this.isSailing) return;
        this.spawnWakeRipple(scene, this.boatBack.x + 32, this.boatBack.y + 8);
        audioManager.playSfx('sfx_water_splash');
      },
    });
    this.startRowing(scene);

    this.sailTween = scene.tweens.add({
      targets: [this.boatBack, this.boatFront],
      x: BOAT_DOCK_WORLD.x,
      duration: 1850,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (!this.boatBack) return;
        this.placeBoatAndRiders(this.boatBack.x, this.boatBack.y, boy, girl);
      },
      onComplete: () => {
        this.isSailing = false;
        this.isDocked = true;
        this.stopWakeTimer();
        this.boatBack?.setRotation(0);
        this.boatFront?.setRotation(0);
        onArrive?.();
      },
    });
  }

  public rockBoat(scene: Phaser.Scene): void {
    if (!this.boatBack || !this.boatFront) return;
    scene.tweens.add({
      targets: [this.boatBack, this.boatFront],
      rotation: { from: -0.055, to: 0.055 },
      duration: 380,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.boatBack?.setRotation(0);
        this.boatFront?.setRotation(0);
      },
    });
    this.spawnWakeRipple(scene, this.boatBack.x, this.boatBack.y + 10);
  }

  public releaseFloatingLantern(scene: Phaser.Scene): void {
    const origin = this.getPosition();
    const lantern = scene.add.image(origin.x + 18, origin.y - 16, SKY_LANTERN_KEY);
    lantern.setDepth(996);
    lantern.setScale(1.15);
    this.tempObjects.push(lantern);

    const halo = scene.add.circle(lantern.x, lantern.y, 13, 0xffcf78, 0.3);
    halo.setBlendMode(Phaser.BlendModes.ADD);
    halo.setDepth(995);
    this.tempObjects.push(halo);

    // Gentle glowing sky lantern rising toward the giant moon!
    const driftX = (Math.random() - 0.5) * 44;
    scene.tweens.add({
      targets: lantern,
      x: origin.x + driftX,
      y: -38 - Math.random() * 24,
      scale: { from: 1.15, to: 0.62 },
      alpha: { from: 1, to: 0 },
      duration: 4200,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        halo.setPosition(lantern.x, lantern.y);
        halo.setAlpha(lantern.alpha * 0.32);
        halo.setScale(lantern.scale);
      },
      onComplete: () => {
        halo.destroy();
        lantern.destroy();
        this.tempObjects = this.tempObjects.filter((o) => o !== lantern && o !== halo);
      },
    });
  }

  public syncRidersWithBob(
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null
  ): void {
    if (!this.boatBack || this.isDocked) return;
    if (boy && boy.active) {
      boy.setY(this.boatBack.y - 5);
    }
    if (girl && girl.active) {
      girl.setY(this.boatBack.y - 5);
    }
    this.oarLeft?.setY(this.boatBack.y + 8);
    this.oarRight?.setY(this.boatBack.y + 8);
    for (let i = 0; i < this.fireflies.length; i += 1) {
      const ff = this.fireflies[i];
      const t = performance.now() * 0.0016 + i * 1.1;
      ff.setPosition(
        this.boatBack.x + 30 + Math.cos(t) * (10 + (i % 3) * 7),
        this.boatBack.y - 10 + Math.sin(t * 1.4) * (6 + (i % 2) * 5)
      );
    }
  }

  private startRowing(scene: Phaser.Scene): void {
    this.stopRowing();
    if (!this.oarLeft || !this.oarRight) return;
    this.rowTween = scene.tweens.add({
      targets: [this.oarLeft, this.oarRight],
      rotation: { from: -0.55, to: 0.72 },
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private stopRowing(): void {
    if (this.rowTween) {
      try {
        this.rowTween.stop();
        this.rowTween.remove();
      } catch {
        // Ignore cleanup errors.
      }
      this.rowTween = null;
    }
    this.oarLeft?.setRotation(0.35);
    this.oarRight?.setRotation(-0.35);
  }

  private spawnWakeRipple(scene: Phaser.Scene, x: number, y: number): void {
    const ripple = scene.add.ellipse(x, y, 16, 4.5, 0xcad8ff, 0.34);
    ripple.setDepth(6);
    ripple.setBlendMode(Phaser.BlendModes.ADD);
    this.tempObjects.push(ripple);

    scene.tweens.add({
      targets: ripple,
      scaleX: { from: 0.85, to: 2.6 },
      scaleY: { from: 0.85, to: 1.85 },
      alpha: { from: 0.38, to: 0 },
      duration: 950,
      ease: 'Sine.easeOut',
      onComplete: () => {
        ripple.destroy();
        this.tempObjects = this.tempObjects.filter((o) => o !== ripple);
      },
    });
  }

  private ensureTextures(scene: Phaser.Scene): void {
    // BACK HALF: curved inner hull, dark wood well, water shadow, bench seats (drawn behind characters)
    if (!scene.textures.exists(BOAT_BACK_KEY)) {
      const tex = scene.textures.createCanvas(BOAT_BACK_KEY, 64, 30);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 64, 30);
        // Water reflection / shadow beneath boat
        ctx.fillStyle = 'rgba(14, 20, 44, 0.56)';
        ctx.fillRect(8, 24, 48, 4);
        ctx.fillRect(12, 27, 40, 2);
        // Back outer outline
        ctx.fillStyle = '#331D15';
        ctx.fillRect(4, 11, 56, 6);
        ctx.fillRect(2, 9, 60, 4);
        // Warm back wood rim
        ctx.fillStyle = '#9C6844';
        ctx.fillRect(4, 10, 56, 3);
        ctx.fillStyle = '#C78E63';
        ctx.fillRect(6, 10, 52, 1);
        // Cozy dark wooden interior well
        ctx.fillStyle = '#4A2C1E';
        ctx.fillRect(6, 12, 52, 6);
        // Plank bench seats + cute pink cushion on each seat!
        ctx.fillStyle = '#7F5235';
        ctx.fillRect(14, 13, 12, 3);
        ctx.fillRect(36, 13, 12, 3);
        ctx.fillStyle = '#E8A5B8';
        ctx.fillRect(16, 13, 8, 2);
        ctx.fillRect(38, 13, 8, 2);
        tex.refresh();
      }
    }

    // FRONT HALF: curved oak outer hull wall, planks, oars, bow lantern (drawn IN FRONT of riders' legs!)
    if (!scene.textures.exists(BOAT_FRONT_KEY)) {
      const tex = scene.textures.createCanvas(BOAT_FRONT_KEY, 64, 30);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 64, 30);
        // Outer dark contour of front curved hull
        ctx.fillStyle = '#2F1B13';
        ctx.fillRect(2, 15, 60, 4);
        ctx.fillRect(5, 19, 54, 4);
        ctx.fillRect(9, 23, 46, 3);
        ctx.fillRect(14, 25, 36, 2);
        // Warm layered oak hull planks
        ctx.fillStyle = '#855336';
        ctx.fillRect(4, 16, 56, 3);
        ctx.fillRect(7, 19, 50, 3);
        ctx.fillStyle = '#6E4229';
        ctx.fillRect(10, 22, 44, 3);
        // Crisp bright wooden gunwale rim along top edge of front wall
        ctx.fillStyle = '#C99065';
        ctx.fillRect(3, 15, 58, 2);
        ctx.fillStyle = '#DFAD82';
        ctx.fillRect(7, 15, 50, 1);
        // Plank seam lines for cozy hand-crafted detail
        ctx.fillStyle = '#52301E';
        ctx.fillRect(6, 19, 52, 1);
        ctx.fillRect(10, 22, 44, 1);
        // Brass rivet trim dots
        ctx.fillStyle = '#E8C587';
        ctx.fillRect(12, 17, 1, 1);
        ctx.fillRect(24, 17, 1, 1);
        ctx.fillRect(38, 17, 1, 1);
        ctx.fillRect(50, 17, 1, 1);
        // Resting wooden oar dipping gently on front side
        ctx.fillStyle = '#C9986E';
        ctx.fillRect(22, 20, 18, 2);
        ctx.fillStyle = '#9E6D47';
        ctx.fillRect(18, 21, 5, 3);
        // Curved bow lantern post + glowing warm lantern at right bow!
        ctx.fillStyle = '#2F1B13';
        ctx.fillRect(55, 5, 2, 11);
        ctx.fillRect(55, 5, 5, 2);
        ctx.fillStyle = '#8C5232';
        ctx.fillRect(58, 7, 5, 1);
        ctx.fillRect(58, 12, 5, 1);
        ctx.fillStyle = '#FFF4C2';
        ctx.fillRect(58, 8, 5, 4);
        ctx.fillStyle = '#FFD07A';
        ctx.fillRect(59, 9, 3, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(60, 9, 1, 1);
        tex.refresh();
      }
    }

    if (!scene.textures.exists(LILY_PAD_KEY)) {
      const tex = scene.textures.createCanvas(LILY_PAD_KEY, 16, 12);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 16, 12);
        ctx.fillStyle = '#2B5B4A';
        ctx.fillRect(3, 3, 10, 6);
        ctx.fillRect(2, 4, 12, 4);
        ctx.fillStyle = '#48886A';
        ctx.fillRect(4, 3, 8, 5);
        ctx.fillRect(3, 4, 10, 3);
        ctx.clearRect(11, 5, 4, 2);
        ctx.fillStyle = '#F2B1C7';
        ctx.fillRect(6, 2, 4, 3);
        ctx.fillStyle = '#FFE3EC';
        ctx.fillRect(7, 2, 2, 2);
        ctx.fillStyle = '#FFE694';
        ctx.fillRect(7, 3, 1, 1);
        tex.refresh();
      }
    }

    if (!scene.textures.exists(SKY_LANTERN_KEY)) {
      const tex = scene.textures.createCanvas(SKY_LANTERN_KEY, 10, 12);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 10, 12);
        ctx.fillStyle = '#8C4D2E';
        ctx.fillRect(2, 1, 6, 1);
        ctx.fillRect(3, 9, 4, 1);
        ctx.fillStyle = '#FFB661';
        ctx.fillRect(2, 2, 6, 7);
        ctx.fillRect(1, 3, 8, 5);
        ctx.fillStyle = '#FFF0B8';
        ctx.fillRect(3, 3, 4, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(4, 5, 2, 2);
        tex.refresh();
      }
    }
  }

  private stopWakeTimer(): void {
    if (this.wakeTimer) {
      try {
        this.wakeTimer.remove(false);
      } catch {
        // Ignore cleanup errors.
      }
      this.wakeTimer = null;
    }
  }

  private stopSail(): void {
    this.stopWakeTimer();
    this.stopRowing();
    if (this.sailTween) {
      try {
        this.sailTween.stop();
        this.sailTween.remove();
      } catch {
        // Ignore cleanup errors.
      }
      this.sailTween = null;
    }
  }

  public destroy(): void {
    this.stopSail();
    if (this.bobTween) {
      try {
        this.bobTween.stop();
        this.bobTween.remove();
      } catch {
        // Ignore cleanup errors.
      }
      this.bobTween = null;
    }
    if (this.glowTween) {
      try {
        this.glowTween.stop();
        this.glowTween.remove();
      } catch {
        // Ignore cleanup errors.
      }
      this.glowTween = null;
    }
    for (const o of this.tempObjects) {
      try {
        o.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tempObjects = [];
    for (const tw of this.ambientTweens) {
      try {
        tw.stop();
        tw.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.ambientTweens = [];
    for (const ff of this.fireflies) {
      try {
        ff.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.fireflies = [];
    for (const pad of this.lilyPads) {
      try {
        pad.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.lilyPads = [];
    this.oarLeft?.destroy();
    this.oarLeft = null;
    this.oarRight?.destroy();
    this.oarRight = null;
    if (this.lanternGlow) {
      try {
        this.lanternGlow.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.lanternGlow = null;
    }
    if (this.boatFront) {
      try {
        this.boatFront.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.boatFront = null;
    }
    if (this.boatBack) {
      try {
        this.boatBack.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.boatBack = null;
    }
    this.isDocked = true;
    this.isSailing = false;
  }
}
