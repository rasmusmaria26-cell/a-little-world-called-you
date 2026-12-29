import Phaser from 'phaser';

const MOON_TEXTURE_KEY = 'pixel_giant_moon';
const CLOUD_TEXTURE_KEY = 'pixel_night_cloud';

/**
 * Renders a crisp 8-bit luminous full moon, twinkling pixel stars,
 * drifting pixel clouds, distant shoreline silhouettes, and a shimmering
 * moonlight reflection directly above the northern edge of Moonlight Lake.
 *
 * Only shown during the "Moon-Watching on the Bridge" date while the
 * camera smoothly pans up inside the real Lake scene.
 */
export class MoonSkyLayer {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private container: Phaser.GameObjects.Container | null = null;
  private reflectionGroup: Phaser.GameObjects.GameObject[] = [];
  private reflectionTweens: Phaser.Tweens.Tween[] = [];
  private visible = false;

  public show(scene: Phaser.Scene, centerX = 344): void {
    this.destroy();
    this.ensureTextures(scene);

    const container = scene.add.container(0, 0);
    container.setDepth(925);
    container.setAlpha(0);
    this.container = container;
    this.visible = true;

    // Seamless twilight sky gradient directly above the northern shoreline (y = -210..28)
    const skyBands: Array<{ y: number; h: number; color: number; alpha: number }> = [
      { y: -210, h: 68, color: 0x090e22, alpha: 1 },
      { y: -142, h: 54, color: 0x111938, alpha: 1 },
      { y: -88, h: 48, color: 0x1c254e, alpha: 1 },
      { y: -40, h: 34, color: 0x2a2f5e, alpha: 1 },
      { y: -6, h: 20, color: 0x3b386b, alpha: 0.94 },
      { y: 14, h: 12, color: 0x4b4275, alpha: 0.62 },
      { y: 26, h: 12, color: 0x56487a, alpha: 0.28 },
    ];
    for (const band of skyBands) {
      const rect = scene.add.rectangle(0, band.y, 760, band.h, band.color, band.alpha);
      rect.setOrigin(0, 0);
      container.add(rect);
    }

    // Distant pine/hill silhouette horizon blending into the real northern shoreline
    const hillGfx = scene.add.graphics();
    hillGfx.fillStyle(0x161f33, 0.96);
    hillGfx.fillRect(-40, 14, 760, 16);
    for (let x = -20; x < 700; x += 22) {
      const peakH = 12 + ((x * 7) % 14);
      hillGfx.fillTriangle(x, 16, x + 13, 16 - peakH, x + 26, 16);
    }
    // Slight dusk mist band right along the horizon waterline
    hillGfx.fillStyle(0x899bc7, 0.14);
    hillGfx.fillRect(-40, 12, 760, 8);
    container.add(hillGfx);

    // Twinkling crisp pixel stars scattered across the night sky
    const starColors = [0xfff9d6, 0xffe8a6, 0xd8b7d8, 0xc9dcff];
    for (let i = 0; i < 64; i += 1) {
      const sx = 60 + ((i * 37 + 19) % 560);
      const sy = -140 + ((i * 29 + 11) % 138);
      const size = i % 7 === 0 ? 2 : 1;
      const star = scene.add.rectangle(
        sx,
        sy,
        size,
        size,
        starColors[i % starColors.length],
        0.35 + (i % 4) * 0.18
      );
      container.add(star);

      const tw = scene.tweens.add({
        targets: star,
        alpha: { from: 0.2, to: 1 },
        duration: 950 + (i % 6) * 290,
        delay: (i % 9) * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(tw);
    }

    // Soft triple radial moonlight halo directly behind the giant pixel moon
    const moonX = centerX;
    const moonY = -12;
    const outerHalo = scene.add.circle(moonX, moonY, 68, 0x899bc7, 0.12);
    const midHalo = scene.add.circle(moonX, moonY, 44, 0xd8b7d8, 0.18);
    const innerHalo = scene.add.circle(moonX, moonY, 29, 0xfff5cf, 0.24);
    outerHalo.setBlendMode(Phaser.BlendModes.ADD);
    midHalo.setBlendMode(Phaser.BlendModes.ADD);
    innerHalo.setBlendMode(Phaser.BlendModes.ADD);
    container.add([outerHalo, midHalo, innerHalo]);

    const haloPulse = scene.tweens.add({
      targets: [outerHalo, midHalo, innerHalo],
      scale: { from: 0.96, to: 1.06 },
      duration: 2800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(haloPulse);

    // Giant crisp 8-bit full moon
    const moon = scene.add.image(moonX, moonY, MOON_TEXTURE_KEY);
    moon.setOrigin(0.5, 0.5);
    moon.setScale(1.6);
    container.add(moon);

    const moonFloat = scene.tweens.add({
      targets: moon,
      y: { from: moonY - 1.5, to: moonY + 1.5 },
      duration: 3600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(moonFloat);

    // Cute drifting 8-bit clouds framing the giant moon
    const cloudSpecs = [
      { startX: centerX - 165, endX: centerX + 195, y: -38, scale: 1.55, alpha: 0.85, dur: 28000 },
      { startX: centerX + 175, endX: centerX - 195, y: -4, scale: 1.35, alpha: 0.72, dur: 34000 },
      { startX: centerX - 140, endX: centerX + 185, y: -62, scale: 1.15, alpha: 0.65, dur: 38000 },
      { startX: centerX + 120, endX: centerX - 175, y: 12, scale: 1.2, alpha: 0.5, dur: 42000 },
    ];
    for (const cs of cloudSpecs) {
      const cloud = scene.add.image(cs.startX, cs.y, CLOUD_TEXTURE_KEY);
      cloud.setScale(cs.scale);
      cloud.setAlpha(cs.alpha);
      container.add(cloud);

      const drift = scene.tweens.add({
        targets: cloud,
        x: { from: cs.startX, to: cs.endX },
        duration: cs.dur,
        repeat: -1,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(drift);
    }

    // Smooth fade-in synced with the upward camera pan
    scene.tweens.add({
      targets: container,
      alpha: 1,
      duration: 750,
      ease: 'Sine.easeOut',
    });

    // Shimmering moonlight reflection ribbon right down the real lake water!
    for (let i = 0; i < 14; i += 1) {
      const ry = 46 + i * 10;
      const rw = Math.max(10, 44 - i * 2);
      const shimmer = scene.add.rectangle(
        moonX + (i % 2 === 0 ? -2 : 2),
        ry,
        rw,
        2,
        i % 3 === 0 ? 0xfff8d6 : 0xd8cce8,
        0.16 + (i < 5 ? 0.14 : 0.06)
      );
      shimmer.setDepth(5);
      shimmer.setBlendMode(Phaser.BlendModes.ADD);
      this.reflectionGroup.push(shimmer);

      const tw = scene.tweens.add({
        targets: shimmer,
        x: { from: shimmer.x - 4, to: shimmer.x + 4 },
        alpha: { from: 0.08, to: 0.36 },
        scaleX: { from: 0.85, to: 1.18 },
        duration: 1400 + (i % 5) * 280,
        delay: i * 95,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.reflectionTweens.push(tw);
    }
  }

  public playShootingStars(scene: Phaser.Scene, centerX = 344): void {
    if (!this.visible) return;
    const streaks = [
      { x0: centerX - 140, y0: -68, x1: centerX + 70, y1: 12, delay: 0 },
      { x0: centerX - 85, y0: -84, x1: centerX + 125, y1: 2, delay: 220 },
      { x0: centerX - 165, y0: -32, x1: centerX + 45, y1: 36, delay: 440 },
    ];

    for (const st of streaks) {
      scene.time.delayedCall(st.delay, () => {
        if (!this.visible) return;
        const head = scene.add.ellipse(st.x0, st.y0, 18, 2.5, 0xfff9d6, 1);
        head.setRotation(Math.atan2(st.y1 - st.y0, st.x1 - st.x0));
        head.setBlendMode(Phaser.BlendModes.ADD);
        head.setDepth(999);
        this.objects.push(head);

        scene.tweens.add({
          targets: head,
          x: st.x1,
          y: st.y1,
          alpha: 0,
          scaleX: 0.35,
          duration: 850,
          ease: 'Quad.easeIn',
          onUpdate: () => {
            if (Math.random() > 0.3) {
              const spark = scene.add.rectangle(head.x, head.y, 2, 2, 0xffe8a6, 0.9);
              spark.setBlendMode(Phaser.BlendModes.ADD);
              spark.setDepth(998);
              scene.tweens.add({
                targets: spark,
                alpha: 0,
                scale: 0.2,
                duration: 380,
                onComplete: () => spark.destroy(),
              });
            }
          },
          onComplete: () => {
            head.destroy();
            this.objects = this.objects.filter((o) => o !== head);
          },
        });
      });
    }
    this.playHeartConstellation(scene, centerX);
  }

  public playHeartConstellation(scene: Phaser.Scene, centerX = 344): void {
    if (!this.visible) return;
    const cx = centerX + 94;
    const cy = -18;
    const pts: Array<[number, number]> = [
      [cx, cy + 16],
      [cx - 12, cy + 6],
      [cx - 18, cy - 5],
      [cx - 14, cy - 15],
      [cx - 6, cy - 17],
      [cx, cy - 10],
      [cx + 6, cy - 17],
      [cx + 14, cy - 15],
      [cx + 18, cy - 5],
      [cx + 12, cy + 6],
      [cx, cy + 16],
    ];

    const g = scene.add.graphics();
    g.lineStyle(1.2, 0xffe8a6, 0.78);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      g.lineTo(pts[i][0], pts[i][1]);
    }
    g.strokePath();
    g.setDepth(996);
    g.setAlpha(0);
    this.objects.push(g);

    const nodes: Phaser.GameObjects.Rectangle[] = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const star = scene.add.rectangle(pts[i][0], pts[i][1], 2.5, 2.5, 0xfff8d6, 1);
      star.setDepth(997);
      star.setAlpha(0);
      this.objects.push(star);
      nodes.push(star);
    }

    scene.tweens.add({
      targets: [g, ...nodes],
      alpha: 0.94,
      duration: 650,
      ease: 'Sine.easeOut',
      onComplete: () => {
        scene.tweens.add({
          targets: [g, ...nodes],
          alpha: 0,
          duration: 1600,
          delay: 1400,
          ease: 'Sine.easeIn',
          onComplete: () => {
            g.destroy();
            for (const n of nodes) n.destroy();
            this.objects = this.objects.filter(
              (o) => o !== g && !nodes.includes(o as Phaser.GameObjects.Rectangle)
            );
          },
        });
      },
    });
  }

  public fadeOutAndDestroy(scene: Phaser.Scene): void {
    const container = this.container;
    this.visible = false;
    if (!container) {
      this.destroy();
      return;
    }
    scene.tweens.add({
      targets: container,
      alpha: 0,
      duration: 380,
      ease: 'Sine.easeIn',
      onComplete: () => this.destroy(),
    });
  }

  private ensureTextures(scene: Phaser.Scene): void {
    if (!scene.textures.exists(MOON_TEXTURE_KEY)) {
      const tex = scene.textures.createCanvas(MOON_TEXTURE_KEY, 32, 32);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 32, 32);
        // Rounded 8-bit cream moon disc
        ctx.fillStyle = '#FFF7D6';
        ctx.fillRect(10, 2, 12, 28);
        ctx.fillRect(6, 4, 20, 24);
        ctx.fillRect(4, 6, 24, 20);
        ctx.fillRect(2, 10, 28, 12);
        // Warm highlight rim
        ctx.fillStyle = '#FFFDF2';
        ctx.fillRect(12, 4, 10, 2);
        ctx.fillRect(6, 8, 4, 6);
        // Soft lunar shading
        ctx.fillStyle = '#F2DEC0';
        ctx.fillRect(18, 20, 6, 4);
        ctx.fillRect(10, 24, 8, 3);
        ctx.fillRect(24, 14, 4, 8);
        // Cute subtle pixel craters
        ctx.fillStyle = '#E8D0AC';
        ctx.fillRect(10, 10, 4, 3);
        ctx.fillRect(19, 13, 3, 3);
        ctx.fillRect(13, 18, 5, 3);
        ctx.fillRect(20, 8, 2, 2);
        ctx.fillStyle = '#DAC09B';
        ctx.fillRect(11, 11, 2, 1);
        ctx.fillRect(15, 19, 2, 1);
        tex.refresh();
      }
    }

    if (!scene.textures.exists(CLOUD_TEXTURE_KEY)) {
      const tex = scene.textures.createCanvas(CLOUD_TEXTURE_KEY, 24, 9);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 24, 9);
        ctx.fillStyle = '#9BA8D6';
        ctx.fillRect(6, 1, 6, 2);
        ctx.fillRect(13, 2, 5, 2);
        ctx.fillStyle = '#536094';
        ctx.fillRect(3, 3, 17, 3);
        ctx.fillRect(1, 5, 22, 3);
        ctx.fillStyle = '#333C6B';
        ctx.fillRect(2, 7, 20, 2);
        tex.refresh();
      }
    }
  }

  public destroy(): void {
    this.visible = false;
    for (const tw of this.tweens) {
      try {
        tw.stop();
        tw.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tweens = [];

    for (const tw of this.reflectionTweens) {
      try {
        tw.stop();
        tw.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.reflectionTweens = [];

    for (const obj of this.reflectionGroup) {
      try {
        obj.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.reflectionGroup = [];

    for (const obj of this.objects) {
      try {
        obj.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.objects = [];

    if (this.container) {
      try {
        this.container.destroy(true);
      } catch {
        // Ignore cleanup errors.
      }
      this.container = null;
    }
  }
}
