import Phaser from 'phaser';

const BOAT_TEXTURE_KEY = 'pixel_rowboat';
const SKY_LANTERN_KEY = 'pixel_sky_lantern';

export const BOAT_DOCK_WORLD = { x: 266, y: 152 };
export const BOAT_CENTER_WORLD = { x: 344, y: 152 };
export const BOAT_SHORE_EXIT_WORLD = { x: 234, y: 152 };

/**
 * Manages the cute 8-bit wooden rowboat for the Moonlight Lake date:
 * - Renders the docked boat on the west shore above the bridge with a pulsing bow lantern
 * - Smoothly sails boy & girl to the center of the upper lake with water-wake ripples
 * - Supports cozy bobbing, gentle "Hold Hands" rocking, and "Release Lantern" floating lanterns
 * - Smoothly sails back to the dock when the date ends
 */
export class BoatManager {
  private boat: Phaser.GameObjects.Image | null = null;
  private lanternGlow: Phaser.GameObjects.Arc | null = null;
  private bobTween: Phaser.Tweens.Tween | null = null;
  private glowTween: Phaser.Tweens.Tween | null = null;
  private sailTween: Phaser.Tweens.Tween | null = null;
  private wakeTimer: Phaser.Time.TimerEvent | null = null;
  private tempObjects: Phaser.GameObjects.GameObject[] = [];
  private isDocked = true;
  private isSailing = false;

  public spawn(scene: Phaser.Scene): void {
    this.destroy();
    this.ensureTextures(scene);

    const boat = scene.add.image(BOAT_DOCK_WORLD.x, BOAT_DOCK_WORLD.y, BOAT_TEXTURE_KEY);
    boat.setOrigin(0.5, 0.5);
    boat.setDepth(8);
    this.boat = boat;
    this.isDocked = true;
    this.isSailing = false;

    const glow = scene.add.circle(BOAT_DOCK_WORLD.x + 15, BOAT_DOCK_WORLD.y - 3, 12, 0xffd58a, 0.24);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    glow.setDepth(12);
    this.lanternGlow = glow;

    this.bobTween = scene.tweens.add({
      targets: boat,
      y: { from: BOAT_DOCK_WORLD.y - 1, to: BOAT_DOCK_WORLD.y + 1.2 },
      duration: 1850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.lanternGlow && this.boat) {
          this.lanternGlow.setPosition(this.boat.x + 15, this.boat.y - 3);
        }
      },
    });

    this.glowTween = scene.tweens.add({
      targets: glow,
      alpha: { from: 0.16, to: 0.34 },
      scale: { from: 0.9, to: 1.15 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  public getPosition(): { x: number; y: number } {
    if (!this.boat) return { ...BOAT_DOCK_WORLD };
    return { x: this.boat.x, y: this.boat.y };
  }

  public sailToCenter(
    scene: Phaser.Scene,
    boy: Phaser.GameObjects.Sprite | null,
    girl: Phaser.GameObjects.Sprite | null,
    onArrive?: () => void
  ): void {
    if (!this.boat) {
      onArrive?.();
      return;
    }

    this.stopSail();
    this.isDocked = false;
    this.isSailing = true;

    const placeRiders = (bx: number, by: number) => {
      if (boy && boy.active) {
        boy.setPosition(bx - 6, by - 4);
        boy.setDepth(10);
      }
      if (girl && girl.active) {
        girl.setPosition(bx + 6, by - 4);
        girl.setDepth(10);
      }
      if (this.lanternGlow) {
        this.lanternGlow.setPosition(bx + 15, by - 3);
      }
    };

    placeRiders(this.boat.x, this.boat.y);

    // Subtle trailing water-wake ripples while sailing
    this.wakeTimer = scene.time.addEvent({
      delay: 190,
      loop: true,
      callback: () => {
        if (!this.boat || !this.isSailing) return;
        this.spawnWakeRipple(scene, this.boat.x - 14, this.boat.y + 4);
      },
    });

    this.sailTween = scene.tweens.add({
      targets: this.boat,
      x: BOAT_CENTER_WORLD.x,
      duration: 2100,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (!this.boat) return;
        placeRiders(this.boat.x, this.boat.y);
      },
      onComplete: () => {
        this.isSailing = false;
        this.stopWakeTimer();
        if (this.boat) {
          placeRiders(this.boat.x, this.boat.y);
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
    if (!this.boat) {
      onArrive?.();
      return;
    }

    this.stopSail();
    this.isSailing = true;

    const placeRiders = (bx: number, by: number) => {
      if (boy && boy.active) {
        boy.setPosition(bx - 6, by - 4);
        boy.setDepth(10);
      }
      if (girl && girl.active) {
        girl.setPosition(bx + 6, by - 4);
        girl.setDepth(10);
      }
      if (this.lanternGlow) {
        this.lanternGlow.setPosition(bx + 15, by - 3);
      }
    };

    this.wakeTimer = scene.time.addEvent({
      delay: 190,
      loop: true,
      callback: () => {
        if (!this.boat || !this.isSailing) return;
        this.spawnWakeRipple(scene, this.boat.x + 14, this.boat.y + 4);
      },
    });

    this.sailTween = scene.tweens.add({
      targets: this.boat,
      x: BOAT_DOCK_WORLD.x,
      duration: 1850,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (!this.boat) return;
        placeRiders(this.boat.x, this.boat.y);
      },
      onComplete: () => {
        this.isSailing = false;
        this.isDocked = true;
        this.stopWakeTimer();
        if (this.boat) {
          this.boat.setRotation(0);
        }
        onArrive?.();
      },
    });
  }

  public rockBoat(scene: Phaser.Scene): void {
    if (!this.boat) return;
    scene.tweens.add({
      targets: this.boat,
      rotation: { from: -0.055, to: 0.055 },
      duration: 380,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.boat?.setRotation(0);
      },
    });
    this.spawnWakeRipple(scene, this.boat.x, this.boat.y + 6);
  }

  public releaseFloatingLantern(scene: Phaser.Scene): void {
    const origin = this.getPosition();
    const lantern = scene.add.image(origin.x + 10, origin.y - 12, SKY_LANTERN_KEY);
    lantern.setDepth(996);
    lantern.setScale(1.0);
    this.tempObjects.push(lantern);

    const halo = scene.add.circle(lantern.x, lantern.y, 11, 0xffcf78, 0.28);
    halo.setBlendMode(Phaser.BlendModes.ADD);
    halo.setDepth(995);
    this.tempObjects.push(halo);

    // Gentle glowing sky lantern rising toward the giant moon!
    const driftX = (Math.random() - 0.5) * 34;
    scene.tweens.add({
      targets: lantern,
      x: origin.x + driftX,
      y: -36 - Math.random() * 26,
      scale: { from: 1.0, to: 0.58 },
      alpha: { from: 1, to: 0 },
      duration: 4200,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        halo.setPosition(lantern.x, lantern.y);
        halo.setAlpha(lantern.alpha * 0.3);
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
    if (!this.boat || this.isDocked) return;
    if (boy && boy.active) {
      boy.setY(this.boat.y - 4);
    }
    if (girl && girl.active) {
      girl.setY(this.boat.y - 4);
    }
  }

  private spawnWakeRipple(scene: Phaser.Scene, x: number, y: number): void {
    const ripple = scene.add.ellipse(x, y, 8, 3, 0xcad8ff, 0.32);
    ripple.setDepth(6);
    ripple.setBlendMode(Phaser.BlendModes.ADD);
    this.tempObjects.push(ripple);

    scene.tweens.add({
      targets: ripple,
      scaleX: { from: 0.8, to: 2.8 },
      scaleY: { from: 0.8, to: 1.9 },
      alpha: { from: 0.36, to: 0 },
      duration: 950,
      ease: 'Sine.easeOut',
      onComplete: () => {
        ripple.destroy();
        this.tempObjects = this.tempObjects.filter((o) => o !== ripple);
      },
    });
  }

  private ensureTextures(scene: Phaser.Scene): void {
    if (!scene.textures.exists(BOAT_TEXTURE_KEY)) {
      const tex = scene.textures.createCanvas(BOAT_TEXTURE_KEY, 40, 20);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 40, 20);
        // Subtle water shadow under hull
        ctx.fillStyle = 'rgba(18, 25, 52, 0.52)';
        ctx.fillRect(5, 16, 30, 3);
        // Outer dark wood hull contour
        ctx.fillStyle = '#3B231A';
        ctx.fillRect(4, 11, 32, 6);
        ctx.fillRect(2, 9, 36, 4);
        ctx.fillRect(6, 15, 28, 2);
        // Warm curved oak planks
        ctx.fillStyle = '#7A4E36';
        ctx.fillRect(3, 10, 34, 4);
        ctx.fillRect(6, 13, 28, 3);
        // Highlight wood rim
        ctx.fillStyle = '#B87D56';
        ctx.fillRect(4, 9, 32, 2);
        ctx.fillRect(8, 12, 24, 1);
        // Cozy dark inner well + plank bench seats
        ctx.fillStyle = '#4E3122';
        ctx.fillRect(6, 10, 28, 2);
        ctx.fillStyle = '#9C6B49';
        ctx.fillRect(10, 10, 5, 2);
        ctx.fillRect(23, 10, 5, 2);
        // Tiny bow lantern post + warm glowing lamp at right bow!
        ctx.fillStyle = '#3B231A';
        ctx.fillRect(34, 4, 1, 6);
        ctx.fillRect(34, 4, 3, 1);
        ctx.fillStyle = '#FFF4C2';
        ctx.fillRect(35, 6, 3, 3);
        ctx.fillStyle = '#FFD07A';
        ctx.fillRect(36, 7, 1, 1);
        // Small wooden oar resting along side
        ctx.fillStyle = '#C9986E';
        ctx.fillRect(15, 14, 10, 1);
        ctx.fillRect(12, 13, 3, 2);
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
    if (this.lanternGlow) {
      try {
        this.lanternGlow.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.lanternGlow = null;
    }
    if (this.boat) {
      try {
        this.boat.destroy();
      } catch {
        // Ignore cleanup errors.
      }
      this.boat = null;
    }
    this.isDocked = true;
    this.isSailing = false;
  }
}
