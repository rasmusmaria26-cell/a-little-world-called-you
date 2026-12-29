import Phaser from 'phaser';

const BENCH_BACK_KEY = 'pixel_garden_bench_back';
const BENCH_FRONT_KEY = 'pixel_garden_bench_front';
const MUSIC_NOTE_KEY = 'pixel_music_note';
const DANDELION_KEY = 'pixel_dandelion_seed';

/**
 * Adds bespoke cinematic pixel-art props, lighting, and atmosphere overlays
 * for the Bedroom Tea Corner, Meadow Picnic, and Cherry Blossom Bench dates.
 * (Zero Unicode emojis — every sprite is crisp procedural 8-bit pixel art.)
 */
export class DateSceneEnhancer {
  private benchBack: Phaser.GameObjects.Image | null = null;
  private benchFront: Phaser.GameObjects.Image | null = null;
  private extraBenches: Phaser.GameObjects.Image[] = [];
  private activeObjects: Phaser.GameObjects.GameObject[] = [];
  private activeTweens: Phaser.Tweens.Tween[] = [];
  private tempObjects: Phaser.GameObjects.GameObject[] = [];
  private container: Phaser.GameObjects.Container | null = null;

  /** Always rendered in the Garden area so the flat tile bench becomes a cute layered seat! */
  public spawnGardenBench(scene: Phaser.Scene, cx: number, cy: number): void {
    this.destroyBench();
    this.ensureTextures(scene);

    const back = scene.add.image(cx, cy - 2, BENCH_BACK_KEY);
    back.setOrigin(0.5, 0.5);
    back.setScale(1.18);
    back.setDepth(Math.round(cy - 6));
    this.benchBack = back;

    const front = scene.add.image(cx, cy - 2, BENCH_FRONT_KEY);
    front.setOrigin(0.5, 0.5);
    front.setScale(1.18);
    front.setDepth(Math.round(cy + 10));
    this.benchFront = front;
  }

  /** Matching decorative cute layered bench (e.g. East Garden courtyard) */
  public spawnDecorativeBench(scene: Phaser.Scene, cx: number, cy: number): void {
    this.ensureTextures(scene);
    const back = scene.add.image(cx, cy - 2, BENCH_BACK_KEY);
    back.setOrigin(0.5, 0.5);
    back.setScale(1.18);
    back.setDepth(Math.round(cy - 6));
    const front = scene.add.image(cx, cy - 2, BENCH_FRONT_KEY);
    front.setOrigin(0.5, 0.5);
    front.setScale(1.18);
    front.setDepth(Math.round(cy + 10));
    this.extraBenches.push(back, front);
  }

  public showForDate(scene: Phaser.Scene, dateId: string, cx: number, cy: number): void {
    this.clearEnhancements();
    this.ensureTextures(scene);

    const container = scene.add.container(0, 0);
    container.setDepth(920);
    container.setAlpha(0);
    this.container = container;

    if (dateId === 'bedroom_tea') {
      // Warm diagonal golden-hour sunbeams across the tea corner
      const beams = [
        { x: cx - 34, y: cy - 12, w: 34, h: 170, angle: -0.45, alpha: 0.14 },
        { x: cx + 12, y: cy - 18, w: 28, h: 175, angle: -0.45, alpha: 0.12 },
        { x: cx + 56, y: cy - 22, w: 22, h: 165, angle: -0.45, alpha: 0.09 },
      ];
      for (const b of beams) {
        const beam = scene.add.rectangle(b.x, b.y, b.w, b.h, 0xffe49e, b.alpha);
        beam.setRotation(b.angle);
        beam.setBlendMode(Phaser.BlendModes.ADD);
        container.add(beam);
      }

      // Cozy floating golden dust motes drifting through the sunbeams
      for (let i = 0; i < 18; i += 1) {
        const mx = cx + (Math.random() - 0.5) * 160;
        const my = cy + (Math.random() - 0.5) * 90;
        const mote = scene.add.circle(mx, my, i % 3 === 0 ? 1.5 : 1, 0xfff5cc, 0.55);
        mote.setBlendMode(Phaser.BlendModes.ADD);
        container.add(mote);
        const tw = scene.tweens.add({
          targets: mote,
          y: { from: my + 8, to: my - 18 },
          x: { from: mx - 6, to: mx + 10 },
          alpha: { from: 0.18, to: 0.78 },
          duration: 2400 + Math.floor(Math.random() * 1400),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.activeTweens.push(tw);
      }

      // Draped twinkling fairy-light string above the tea corner
      this.addFairyString(scene, container, cx - 78, cy - 44, cx + 78, cy - 44, 9);

      // Warm amber lamp pool glow directly over the tea tray
      const pool = scene.add.circle(cx, cy, 42, 0xffd27a, 0.18);
      pool.setBlendMode(Phaser.BlendModes.ADD);
      container.add(pool);
      const pulse = scene.tweens.add({
        targets: pool,
        scale: { from: 0.94, to: 1.08 },
        alpha: { from: 0.14, to: 0.24 },
        duration: 2200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(pulse);
    } else if (dateId === 'meadow_picnic') {
      // Soft diagonal sunlit rays across the blooming meadow
      const rays = [
        { x: cx - 54, y: cy - 18, w: 40, h: 190, angle: -0.35, alpha: 0.1 },
        { x: cx + 18, y: cy - 16, w: 48, h: 195, angle: -0.35, alpha: 0.11 },
      ];
      for (const r of rays) {
        const ray = scene.add.rectangle(r.x, r.y, r.w, r.h, 0xfff5c2, r.alpha);
        ray.setRotation(r.angle);
        ray.setBlendMode(Phaser.BlendModes.ADD);
        container.add(ray);
      }

      // Gentle floating sunlit pollen / breeze flecks
      for (let i = 0; i < 20; i += 1) {
        const px = cx - 95 + Math.random() * 190;
        const py = cy - 65 + Math.random() * 120;
        const speck = scene.add.circle(px, py, 1.2, i % 2 === 0 ? 0xffffff : 0xffe8a6, 0.52);
        container.add(speck);
        const tw = scene.tweens.add({
          targets: speck,
          x: px + 36,
          y: py - 12,
          alpha: { from: 0.12, to: 0.72 },
          duration: 2800 + Math.floor(Math.random() * 1800),
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.activeTweens.push(tw);
      }
    } else if (dateId === 'garden_bench') {
      // Soft romantic lavender-rose twilight aura behind the sakura bench
      const aura = scene.add.circle(cx, cy - 10, 62, 0xf2a6c4, 0.15);
      aura.setBlendMode(Phaser.BlendModes.ADD);
      container.add(aura);
      const auraPulse = scene.tweens.add({
        targets: aura,
        scale: { from: 0.94, to: 1.09 },
        alpha: { from: 0.11, to: 0.22 },
        duration: 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(auraPulse);

      // Draped twinkling fairy-light string arching gracefully above the bench!
      this.addFairyString(scene, container, cx - 82, cy - 42, cx + 82, cy - 42, 11);
    }

    scene.tweens.add({
      targets: container,
      alpha: 1,
      duration: 600,
      ease: 'Sine.easeOut',
    });
  }

  public playMusicNotes(scene: Phaser.Scene, cx: number, cy: number): void {
    this.ensureTextures(scene);
    const tints = [0xffe8a6, 0xf5a6be, 0xd8c8f0, 0xfff5d6];
    for (let i = 0; i < 10; i += 1) {
      scene.time.delayedCall(i * 110, () => {
        const nx = cx + (Math.random() - 0.5) * 44;
        const ny = cy - 12;
        const note = scene.add.image(nx, ny, MUSIC_NOTE_KEY);
        note.setDepth(998);
        note.setScale(0.9 + Math.random() * 0.45);
        note.setTint(tints[i % tints.length]);
        this.tempObjects.push(note);

        scene.tweens.add({
          targets: note,
          x: nx + (i % 2 === 0 ? 18 : -16),
          y: ny - 46 - Math.random() * 14,
          alpha: { from: 1, to: 0 },
          scale: { from: note.scale, to: note.scale * 1.25 },
          duration: 1550,
          ease: 'Sine.easeOut',
          onComplete: () => {
            note.destroy();
            this.tempObjects = this.tempObjects.filter((o) => o !== note);
          },
        });
      });
    }
  }

  public playDandelions(scene: Phaser.Scene, cx: number, cy: number): void {
    this.ensureTextures(scene);
    for (let i = 0; i < 26; i += 1) {
      const sx = cx - 80 + Math.random() * 90;
      const sy = cy - 18 + Math.random() * 44;
      const seed = scene.add.image(sx, sy, DANDELION_KEY);
      seed.setDepth(997);
      seed.setScale(0.85 + Math.random() * 0.4);
      seed.setAlpha(0.92);
      this.tempObjects.push(seed);

      scene.tweens.add({
        targets: seed,
        x: sx + 80 + Math.random() * 65,
        y: sy - 28 - Math.random() * 24,
        rotation: (Math.random() - 0.5) * 1.4,
        alpha: { from: 0.95, to: 0 },
        duration: 2100 + Math.random() * 1200,
        delay: i * 48,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          seed.destroy();
          this.tempObjects = this.tempObjects.filter((o) => o !== seed);
        },
      });
    }
  }

  public playLightLanterns(scene: Phaser.Scene, cx: number, cy: number): void {
    const lanternSpots = [
      { x: cx - 56, y: cy - 10 },
      { x: cx + 56, y: cy - 10 },
      { x: cx - 32, y: cy - 38 },
      { x: cx + 32, y: cy - 38 },
      { x: cx, y: cy - 48 },
    ];
    for (let i = 0; i < lanternSpots.length; i += 1) {
      const ls = lanternSpots[i];
      const halo = scene.add.circle(ls.x, ls.y, 24, 0xffcf78, 0.34);
      halo.setBlendMode(Phaser.BlendModes.ADD);
      halo.setDepth(995);
      this.tempObjects.push(halo);
      scene.tweens.add({
        targets: halo,
        scale: { from: 0.65, to: 1.75 },
        alpha: 0,
        duration: 1500 + i * 160,
        ease: 'Sine.easeOut',
        onComplete: () => {
          halo.destroy();
          this.tempObjects = this.tempObjects.filter((o) => o !== halo);
        },
      });
    }

    // Rising warm golden blossom sparks floating into the sakura canopy
    for (let i = 0; i < 18; i += 1) {
      const sx = cx + (Math.random() - 0.5) * 120;
      const sy = cy + 12;
      const spark = scene.add.circle(
        sx,
        sy,
        1.5,
        i % 2 === 0 ? 0xffe49e : 0xffb8ce,
        0.92
      );
      spark.setBlendMode(Phaser.BlendModes.ADD);
      spark.setDepth(997);
      this.tempObjects.push(spark);
      scene.tweens.add({
        targets: spark,
        y: sy - 58 - Math.random() * 28,
        x: sx + (Math.random() - 0.5) * 24,
        alpha: 0,
        duration: 1500 + Math.random() * 900,
        delay: i * 55,
        ease: 'Sine.easeOut',
        onComplete: () => {
          spark.destroy();
          this.tempObjects = this.tempObjects.filter((o) => o !== spark);
        },
      });
    }
  }

  public fadeOutAndDestroy(scene: Phaser.Scene): void {
    const container = this.container;
    if (!container) {
      this.clearEnhancements();
      return;
    }
    scene.tweens.add({
      targets: container,
      alpha: 0,
      duration: 360,
      ease: 'Sine.easeIn',
      onComplete: () => this.clearEnhancements(),
    });
  }

  private addFairyString(
    scene: Phaser.Scene,
    container: Phaser.GameObjects.Container,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    count: number
  ): void {
    const wire = scene.add.graphics();
    wire.lineStyle(0.9, 0x3b2824, 0.72);
    wire.beginPath();
    wire.moveTo(x0, y0);
    for (let i = 1; i <= count; i += 1) {
      const t = i / count;
      const wx = Phaser.Math.Linear(x0, x1, t);
      const wy = Phaser.Math.Linear(y0, y1, t) + Math.sin(t * Math.PI) * 14;
      wire.lineTo(wx, wy);
    }
    wire.strokePath();
    container.add(wire);

    const colors = [0xffe89e, 0xffb8ce, 0xfff5cc, 0xd8c8f0];
    for (let i = 1; i < count; i += 1) {
      const t = i / count;
      const bx = Phaser.Math.Linear(x0, x1, t);
      const by = Phaser.Math.Linear(y0, y1, t) + Math.sin(t * Math.PI) * 14 + 2;
      const color = colors[i % colors.length];
      const halo = scene.add.circle(bx, by, 6, color, 0.28);
      halo.setBlendMode(Phaser.BlendModes.ADD);
      const bulb = scene.add.circle(bx, by, 1.8, 0xfffbf2, 0.95);
      container.add([halo, bulb]);
      const tw = scene.tweens.add({
        targets: [halo, bulb],
        alpha: { from: 0.25, to: 1 },
        scale: { from: 0.85, to: 1.2 },
        duration: 900 + (i % 4) * 260,
        delay: i * 90,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(tw);
    }
  }

  private ensureTextures(scene: Phaser.Scene): void {
    // BACK HALF of cute Garden Park Bench (slatted oak backrest, curved iron arms, blush cushions!)
    if (!scene.textures.exists(BENCH_BACK_KEY)) {
      const tex = scene.textures.createCanvas(BENCH_BACK_KEY, 54, 28);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 54, 28);
        // Soft ground contact shadow
        ctx.fillStyle = 'rgba(22, 16, 30, 0.42)';
        ctx.fillRect(4, 23, 46, 4);
        // Dark wrought-iron curved side uprights
        ctx.fillStyle = '#2B2433';
        ctx.fillRect(4, 5, 3, 18);
        ctx.fillRect(47, 5, 3, 18);
        ctx.fillRect(3, 10, 5, 2);
        ctx.fillRect(46, 10, 5, 2);
        // Top ornate backrest wooden slats
        ctx.fillStyle = '#3B231A';
        ctx.fillRect(6, 4, 42, 12);
        ctx.fillStyle = '#9C6844';
        ctx.fillRect(7, 5, 40, 3);
        ctx.fillRect(7, 9, 40, 3);
        ctx.fillStyle = '#C78E63';
        ctx.fillRect(8, 5, 38, 1);
        ctx.fillRect(8, 9, 38, 1);
        // Warm seat base + two cute pink plaid cushions!
        ctx.fillStyle = '#7A4D32';
        ctx.fillRect(6, 13, 42, 5);
        ctx.fillStyle = '#F2B1C7';
        ctx.fillRect(10, 12, 14, 4);
        ctx.fillRect(30, 12, 14, 4);
        ctx.fillStyle = '#FFE2EC';
        ctx.fillRect(12, 12, 10, 2);
        ctx.fillRect(32, 12, 10, 2);
        tex.refresh();
      }
    }

    // FRONT HALF of cute Garden Park Bench (wooden seat lip, wrought-iron legs & armrests!)
    if (!scene.textures.exists(BENCH_FRONT_KEY)) {
      const tex = scene.textures.createCanvas(BENCH_FRONT_KEY, 54, 28);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 54, 28);
        // Front seat rim
        ctx.fillStyle = '#3B231A';
        ctx.fillRect(4, 16, 46, 4);
        ctx.fillStyle = '#B87E55';
        ctx.fillRect(5, 16, 44, 2);
        ctx.fillStyle = '#DFAD82';
        ctx.fillRect(7, 16, 40, 1);
        // Wrought-iron legs & delicate crossbar
        ctx.fillStyle = '#2B2433';
        ctx.fillRect(6, 20, 3, 6);
        ctx.fillRect(45, 20, 3, 6);
        ctx.fillRect(5, 25, 5, 2);
        ctx.fillRect(44, 25, 5, 2);
        ctx.fillRect(9, 21, 36, 1);
        // Tiny pink sakura blossom petals resting on the armrests
        ctx.fillStyle = '#FFB8CE';
        ctx.fillRect(3, 10, 2, 2);
        ctx.fillRect(49, 11, 2, 1);
        ctx.fillStyle = '#FFE6EE';
        ctx.fillRect(4, 10, 1, 1);
        tex.refresh();
      }
    }

    if (!scene.textures.exists(MUSIC_NOTE_KEY)) {
      const tex = scene.textures.createCanvas(MUSIC_NOTE_KEY, 10, 12);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 10, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(4, 1, 4, 2);
        ctx.fillRect(4, 2, 1, 7);
        ctx.fillRect(7, 2, 1, 6);
        ctx.fillRect(2, 8, 3, 3);
        ctx.fillRect(5, 7, 3, 3);
        tex.refresh();
      }
    }

    if (!scene.textures.exists(DANDELION_KEY)) {
      const tex = scene.textures.createCanvas(DANDELION_KEY, 9, 9);
      const ctx = tex?.getContext();
      if (tex && ctx) {
        ctx.clearRect(0, 0, 9, 9);
        ctx.fillStyle = '#FFFDF5';
        ctx.fillRect(4, 1, 1, 3);
        ctx.fillRect(2, 2, 2, 1);
        ctx.fillRect(5, 2, 2, 1);
        ctx.fillRect(1, 4, 7, 1);
        ctx.fillStyle = '#E8D8B8';
        ctx.fillRect(4, 5, 1, 3);
        ctx.fillRect(3, 7, 1, 1);
        tex.refresh();
      }
    }
  }

  public clearEnhancements(): void {
    for (const tw of this.activeTweens) {
      try {
        tw.stop();
        tw.remove();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeTweens = [];

    for (const o of this.tempObjects) {
      try {
        o.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.tempObjects = [];

    for (const o of this.activeObjects) {
      try {
        o.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.activeObjects = [];

    if (this.container) {
      try {
        this.container.destroy(true);
      } catch {
        // Ignore cleanup errors.
      }
      this.container = null;
    }
  }

  public destroyBench(): void {
    this.benchBack?.destroy();
    this.benchBack = null;
    this.benchFront?.destroy();
    this.benchFront = null;
    for (const b of this.extraBenches) {
      try {
        b.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
    this.extraBenches = [];
  }

  public destroy(): void {
    this.clearEnhancements();
    this.destroyBench();
  }
}
