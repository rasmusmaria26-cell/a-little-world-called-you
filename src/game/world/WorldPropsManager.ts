import Phaser from 'phaser';
import type { AreaId } from '../../shared/types.ts';

/**
 * Adds cohesive, intentionally placed 8-bit pixel-art props snapped cleanly
 * to real furniture, porches, shorelines, fences, and courtyard landmarks.
 * Zero randomly scattered clutter, zero external downloads, 100% leak-free cleanup.
 */
export class WorldPropsManager {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private texturesReady = false;

  public buildForArea(scene: Phaser.Scene, areaId: AreaId): void {
    this.destroy();
    this.ensureTextures(scene);

    switch (areaId) {
      case 'bedroom':
        this.buildBedroomProps(scene);
        break;
      case 'meadow':
        this.buildMeadowProps(scene);
        break;
      case 'lake':
        this.buildLakeProps(scene);
        break;
      case 'garden':
        this.buildGardenProps(scene);
        break;
    }
  }

  private buildBedroomProps(scene: Phaser.Scene): void {
    // Snug 16x11 cottage bedroom (256x176) — every prop snapped directly to real furniture!
    // 1. Soft woven pastel rug aligned exactly over center rug tiles (cols 6..9, rows 4..7)
    const rug = scene.add.image(128, 96, 'prop_bedroom_rug');
    rug.setDepth(1);
    this.objects.push(rug);

    // 2. Framed pixel wall art symmetrically flanking the north center picture
    const frameA = scene.add.image(104, 8, 'prop_wall_frame');
    frameA.setDepth(2);
    const frameB = scene.add.image(152, 8, 'prop_wall_frame_b');
    frameB.setDepth(2);
    this.objects.push(frameA, frameB);

    // 3. Bedside lamp snapped onto the real NIGHTSTAND (col 3, row 2 -> 56, 30)
    const lamp = scene.add.image(56, 26, 'prop_bedside_lamp');
    lamp.setDepth(42);
    const lampGlow = scene.add.circle(56, 22, 20, 0xffd580, 0.24);
    lampGlow.setBlendMode(Phaser.BlendModes.ADD);
    lampGlow.setDepth(4);
    this.objects.push(lamp, lampGlow);
    this.tweens.push(
      scene.tweens.add({
        targets: lampGlow,
        alpha: { from: 0.14, to: 0.3 },
        scale: { from: 0.94, to: 1.08 },
        duration: 2100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // 4. Vinyl record player snapped onto the real STUDY DESK (cols 10..11, row 2 -> 176, 32)
    const vinyl = scene.add.image(176, 32, 'prop_vinyl_player');
    vinyl.setDepth(42);
    const discGlint = scene.add.circle(173, 29, 1.4, 0xe8d8f5, 0.85);
    discGlint.setDepth(43);
    this.objects.push(vinyl, discGlint);
    this.tweens.push(
      scene.tweens.add({
        targets: discGlint,
        x: { from: 172, to: 177 },
        alpha: { from: 0.3, to: 0.95 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // 5. Flickering warm candle snapped onto the real SIDE CHEST (col 1, row 6 -> 24, 98)
    const candle = scene.add.image(24, 96, 'prop_candle');
    candle.setDepth(104);
    const flame = scene.add.circle(24, 89, 1.5, 0xfff0a6, 0.95);
    flame.setDepth(105);
    const candleHalo = scene.add.circle(24, 90, 12, 0xffcf70, 0.22);
    candleHalo.setBlendMode(Phaser.BlendModes.ADD);
    candleHalo.setDepth(4);
    this.objects.push(candle, flame, candleHalo);
    this.tweens.push(
      scene.tweens.add({
        targets: [flame, candleHalo],
        alpha: { from: 0.16, to: 0.96 },
        scale: { from: 0.9, to: 1.15 },
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // 6. Sleeping cat cushion tucked cozily right beside the bed
    const cushion = scene.add.image(56, 60, 'prop_cat_cushion');
    cushion.setDepth(60);
    this.objects.push(cushion);

    // 7. Symmetrical potted ferns flanking the south bedroom doorway (cols 7..8 -> 128)
    const doorPlants: Array<[number, number]> = [
      [100, 152],
      [156, 152],
    ];
    for (const [px, py] of doorPlants) {
      const p = scene.add.image(px, py, 'prop_fern_pot');
      p.setDepth(Math.round(py));
      this.objects.push(p);
      this.tweens.push(
        scene.tweens.add({
          targets: p,
          rotation: { from: -0.025, to: 0.025 },
          duration: 2400 + Math.floor(Math.random() * 800),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }
  }

  private buildMeadowProps(scene: Phaser.Scene): void {
    // 1. Cohesive Stardew-style Cottage hero sprite on the west side opening onto the dirt path!
    const cottage = scene.add.image(40, 186, 'prop_meadow_cottage');
    cottage.setOrigin(0.5, 0.85);
    cottage.setDepth(184);
    this.objects.push(cottage);

    // Warm glowing porch lantern beside the arched cottage door
    const porchGlow = scene.add.circle(48, 174, 18, 0xffd580, 0.24);
    porchGlow.setBlendMode(Phaser.BlendModes.ADD);
    porchGlow.setDepth(4);
    this.objects.push(porchGlow);
    this.tweens.push(
      scene.tweens.add({
        targets: porchGlow,
        alpha: { from: 0.14, to: 0.28 },
        scale: { from: 0.94, to: 1.08 },
        duration: 1900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // Gentle animated chimney smoke puffs drifting softly upward from the cottage roof!
    for (let i = 0; i < 3; i += 1) {
      const puff = scene.add.circle(60, 126, 3.2, 0xfff8f0, 0.42);
      puff.setDepth(188);
      this.objects.push(puff);
      this.tweens.push(
        scene.tweens.add({
          targets: puff,
          y: { from: 126, to: 92 },
          x: { from: 60, to: 72 },
          scale: { from: 0.65, to: 1.75 },
          alpha: { from: 0.45, to: 0 },
          duration: 2800,
          delay: i * 920,
          repeat: -1,
          ease: 'Sine.easeOut',
        })
      );
    }

    // 2. Flower tufts tucked neatly beside the cottage porch, fences, and benches (NO random scattering!)
    const tufts: Array<[number, number, number]> = [
      [18, 188, 0xf5b6cc],
      [62, 188, 0xffe89e],
      [78, 60, 0xffffff],
      [212, 60, 0xf5b6cc],
      [382, 362, 0xd8c8f0],
      [554, 362, 0xffe89e],
      [152, 286, 0xf5b6cc],
      [202, 286, 0xffe89e],
      [408, 270, 0xd8c8f0],
      [458, 270, 0xffffff],
    ];
    for (const [tx, ty, tint] of tufts) {
      const tuft = scene.add.image(tx, ty, 'prop_flower_tuft');
      tuft.setOrigin(0.5, 0.9);
      tuft.setTint(tint);
      tuft.setDepth(Math.round(ty - 4));
      this.objects.push(tuft);
      this.tweens.push(
        scene.tweens.add({
          targets: tuft,
          rotation: { from: -0.07, to: 0.07 },
          duration: 1900 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // 3. Berry bushes neatly tucked at fence corners & cottage garden side
    const bushes: Array<[number, number]> = [
      [72, 178],
      [68, 56],
      [218, 56],
      [372, 358],
      [562, 358],
    ];
    for (const [bx, by] of bushes) {
      const bush = scene.add.image(bx, by, 'prop_berry_bush');
      bush.setDepth(Math.round(by));
      this.objects.push(bush);
    }

    // 4. Mushroom clusters nestled naturally right at the base of oak tree trunks!
    const shrooms: Array<[number, number]> = [
      [96, 108],
      [272, 304],
      [544, 336],
    ];
    for (const [mx, my] of shrooms) {
      const shroom = scene.add.image(mx, my, 'prop_mushroom_cluster');
      shroom.setDepth(Math.round(my - 2));
      const glow = scene.add.circle(mx, my - 2, 10, 0xffe49e, 0.14);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(4);
      this.objects.push(shroom, glow);
      this.tweens.push(
        scene.tweens.add({
          targets: glow,
          alpha: { from: 0.06, to: 0.2 },
          duration: 2100 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // 5. Wooden signpost neatly beside the east dirt path leading to Moonlight Lake
    const sign = scene.add.image(568, 180, 'prop_signpost');
    sign.setDepth(180);
    this.objects.push(sign);
  }

  private buildLakeProps(scene: Phaser.Scene): void {
    // 1. Cattail reeds hugging the exact west & east shoreline water edges symmetrically
    const reeds: Array<[number, number]> = [
      [254, 72],
      [254, 114],
      [254, 178],
      [254, 294],
      [254, 342],
      [434, 72],
      [434, 114],
      [434, 178],
      [434, 294],
      [434, 342],
    ];
    for (const [rx, ry] of reeds) {
      const reed = scene.add.image(rx, ry, 'prop_cattail_reeds');
      reed.setOrigin(0.5, 0.92);
      reed.setDepth(Math.round(ry));
      this.objects.push(reed);
      this.tweens.push(
        scene.tweens.add({
          targets: reed,
          rotation: { from: -0.07, to: 0.07 },
          duration: 2200 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // 2. Wooden dock pilings & coiled rope framing the exact Moonlight Boat dock (col 15, row 9)
    const pilingTop = scene.add.image(244, 134, 'prop_dock_piling');
    pilingTop.setDepth(134);
    const pilingBot = scene.add.image(244, 170, 'prop_dock_piling');
    pilingBot.setDepth(170);
    const rope = scene.add.image(236, 136, 'prop_rope_coil');
    rope.setDepth(133);
    this.objects.push(pilingTop, pilingBot, rope);

    // 3. Symmetrical glowing stone lanterns flanking the bridge & shore paths
    const lanterns: Array<[number, number]> = [
      [226, 180],
      [454, 180],
      [226, 272],
      [454, 272],
    ];
    for (const [lx, ly] of lanterns) {
      const ln = scene.add.image(lx, ly, 'prop_stone_lantern');
      ln.setDepth(Math.round(ly));
      const glow = scene.add.circle(lx, ly - 5, 18, 0xffdca0, 0.22);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(4);
      this.objects.push(ln, glow);
      this.tweens.push(
        scene.tweens.add({
          targets: glow,
          alpha: { from: 0.14, to: 0.3 },
          scale: { from: 0.94, to: 1.08 },
          duration: 1800 + Math.floor(Math.random() * 700),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // 4. Glowing moon mushrooms nestled right at the base of the 4 pine/willow trunks
    const moonShrooms: Array<[number, number]> = [
      [64, 78],
      [512, 78],
      [64, 334],
      [608, 382],
    ];
    for (const [mx, my] of moonShrooms) {
      const ms = scene.add.image(mx, my, 'prop_moon_mushroom');
      ms.setDepth(Math.round(my - 2));
      const glow = scene.add.circle(mx, my - 2, 11, 0xb8d8ff, 0.2);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(4);
      this.objects.push(ms, glow);
      this.tweens.push(
        scene.tweens.add({
          targets: glow,
          alpha: { from: 0.1, to: 0.28 },
          duration: 2400 + Math.floor(Math.random() * 800),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }
  }

  private buildGardenProps(scene: Phaser.Scene): void {
    // 1. Romantic sakura trellis archway centered cleanly over the north petal path
    const arch = scene.add.image(288, 218, 'prop_sakura_arch');
    arch.setOrigin(0.5, 0.85);
    arch.setDepth(210);
    this.objects.push(arch);

    // 2. Mini koi/petal fountain basin centered on the east courtyard lawn
    const fountain = scene.add.image(432, 200, 'prop_petal_fountain');
    fountain.setDepth(198);
    this.objects.push(fountain);
    for (let i = 0; i < 2; i += 1) {
      const ripple = scene.add.ellipse(432, 200, 10, 5);
      ripple.setStrokeStyle(0.9, 0xffe6f0, 0.55);
      ripple.setDepth(199);
      this.objects.push(ripple);
      this.tweens.push(
        scene.tweens.add({
          targets: ripple,
          scaleX: { from: 0.6, to: 1.9 },
          scaleY: { from: 0.6, to: 1.8 },
          alpha: { from: 0.65, to: 0 },
          duration: 1900,
          delay: i * 950,
          repeat: -1,
          ease: 'Sine.easeOut',
        })
      );
    }

    // 3. Symmetrical glowing paper lantern posts flanking the petal pathway
    const posts: Array<[number, number]> = [
      [252, 266],
      [324, 266],
      [252, 182],
      [324, 182],
    ];
    for (const [lx, ly] of posts) {
      const post = scene.add.image(lx, ly, 'prop_paper_lantern');
      post.setDepth(Math.round(ly));
      const glow = scene.add.circle(lx, ly - 8, 18, 0xffd094, 0.24);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setDepth(4);
      this.objects.push(post, glow);
      this.tweens.push(
        scene.tweens.add({
          targets: glow,
          alpha: { from: 0.14, to: 0.32 },
          scale: { from: 0.94, to: 1.08 },
          duration: 1700 + Math.floor(Math.random() * 700),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // 4. Symmetrical fallen sakura petal clusters framing the two benches & fountain
    const clusters: Array<[number, number]> = [
      [164, 268],
      [220, 268],
      [356, 268],
      [412, 268],
      [224, 152],
      [352, 152],
    ];
    for (const [px, py] of clusters) {
      const c = scene.add.image(px, py, 'prop_petal_pile');
      c.setDepth(1);
      this.objects.push(c);
    }
  }

  private ensureTextures(scene: Phaser.Scene): void {
    if (this.texturesReady) return;
    this.texturesReady = true;

    const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const tex = scene.textures.createCanvas(key, w, h);
      const ctx = tex?.getContext();
      if (!tex || !ctx) return;
      ctx.clearRect(0, 0, w, h);
      draw(ctx);
      tex.refresh();
    };

    // Stardew-style Cozy Cottage Hero Sprite (80x68)
    make('prop_meadow_cottage', 80, 68, (ctx) => {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(26, 44, 32, 0.32)';
      ctx.fillRect(6, 60, 68, 7);
      // Stone chimney on right side of roof
      ctx.fillStyle = '#4E5466';
      ctx.fillRect(54, 4, 10, 18);
      ctx.fillStyle = '#7E8596';
      ctx.fillRect(56, 5, 6, 15);
      ctx.fillStyle = '#A8AEB8';
      ctx.fillRect(54, 3, 10, 3);
      // Pitched warm rose-terracotta shingled roof
      ctx.fillStyle = '#52212E';
      ctx.fillRect(10, 12, 60, 6);
      ctx.fillRect(6, 18, 68, 7);
      ctx.fillRect(3, 25, 74, 7);
      ctx.fillStyle = '#A84860';
      ctx.fillRect(12, 13, 56, 5);
      ctx.fillRect(8, 19, 64, 6);
      ctx.fillRect(5, 25, 70, 6);
      // Sunlit roof ridge & shingle rows
      ctx.fillStyle = '#C96880';
      ctx.fillRect(14, 13, 52, 2);
      ctx.fillRect(9, 19, 62, 2);
      ctx.fillRect(6, 25, 68, 2);
      ctx.fillStyle = '#7D3044';
      for (let x = 8; x < 72; x += 8) {
        ctx.fillRect(x, 22, 6, 1);
        ctx.fillRect(x - 2, 29, 6, 1);
      }
      // Cream plaster cottage walls with dark timber beams
      ctx.fillStyle = '#3B261A';
      ctx.fillRect(8, 32, 64, 31);
      ctx.fillStyle = '#F2DEC2';
      ctx.fillRect(10, 33, 60, 28);
      ctx.fillStyle = '#D9BE9C';
      ctx.fillRect(10, 56, 60, 5);
      // Timber posts
      ctx.fillStyle = '#6E452D';
      ctx.fillRect(10, 32, 3, 29);
      ctx.fillRect(67, 32, 3, 29);
      ctx.fillRect(10, 32, 60, 2);
      // Warm arched wooden cottage door (opening right onto the dirt path!)
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(28, 42, 16, 20);
      ctx.fillRect(30, 40, 12, 22);
      ctx.fillStyle = '#8C583B';
      ctx.fillRect(30, 42, 12, 19);
      ctx.fillStyle = '#B87E55';
      ctx.fillRect(31, 43, 10, 16);
      ctx.fillStyle = '#6E4229';
      ctx.fillRect(36, 42, 1, 19);
      // Brass doorknob
      ctx.fillStyle = '#FFE49E';
      ctx.fillRect(39, 51, 2, 2);
      // Stone doorstep
      ctx.fillStyle = '#9BA2B0';
      ctx.fillRect(27, 61, 18, 4);
      ctx.fillStyle = '#C4CAD4';
      ctx.fillRect(29, 61, 14, 2);
      // Left glowing window with blush flower box
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(14, 41, 11, 11);
      ctx.fillStyle = '#FFF0B8';
      ctx.fillRect(16, 43, 7, 7);
      ctx.fillStyle = '#6E452D';
      ctx.fillRect(19, 43, 1, 7);
      ctx.fillRect(16, 46, 7, 1);
      ctx.fillStyle = '#8C583B';
      ctx.fillRect(13, 52, 13, 3);
      ctx.fillStyle = '#F5B6CC';
      ctx.fillRect(15, 50, 2, 2);
      ctx.fillRect(21, 50, 2, 2);
      // Right glowing window with blush flower box
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(51, 41, 12, 11);
      ctx.fillStyle = '#FFF0B8';
      ctx.fillRect(53, 43, 8, 7);
      ctx.fillStyle = '#6E452D';
      ctx.fillRect(56, 43, 1, 7);
      ctx.fillRect(53, 46, 8, 1);
      ctx.fillStyle = '#8C583B';
      ctx.fillRect(50, 52, 14, 3);
      ctx.fillStyle = '#FFE49E';
      ctx.fillRect(52, 50, 2, 2);
      ctx.fillStyle = '#F5B6CC';
      ctx.fillRect(58, 50, 2, 2);
      // Tiny glowing porch lantern hanging right beside the door
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(45, 42, 4, 2);
      ctx.fillStyle = '#FFF4C2';
      ctx.fillRect(45, 44, 4, 5);
      ctx.fillStyle = '#FFD07A';
      ctx.fillRect(46, 45, 2, 3);
    });

    make('prop_bedroom_rug', 64, 48, (ctx) => {
      ctx.fillStyle = '#E8AFC0';
      ctx.fillRect(3, 3, 58, 42);
      ctx.fillStyle = '#F5D8DB';
      ctx.fillRect(6, 6, 52, 36);
      ctx.fillStyle = '#FFF5EE';
      ctx.fillRect(10, 10, 44, 28);
      ctx.fillStyle = '#D896AB';
      ctx.fillRect(27, 19, 10, 10);
      ctx.fillStyle = '#F2C5D3';
      ctx.fillRect(29, 21, 6, 6);
      ctx.fillStyle = '#F5E6D3';
      for (let y = 5; y < 44; y += 4) {
        ctx.fillRect(0, y, 3, 2);
        ctx.fillRect(61, y, 3, 2);
      }
    });

    make('prop_wall_frame', 18, 14, (ctx) => {
      ctx.fillStyle = '#5C3A28';
      ctx.fillRect(1, 1, 16, 12);
      ctx.fillStyle = '#FFF5E8';
      ctx.fillRect(3, 3, 12, 8);
      ctx.fillStyle = '#9EC5E8';
      ctx.fillRect(3, 3, 12, 4);
      ctx.fillStyle = '#9CC48E';
      ctx.fillRect(3, 7, 12, 4);
      ctx.fillStyle = '#F5B6CC';
      ctx.fillRect(7, 5, 4, 3);
    });

    make('prop_wall_frame_b', 16, 14, (ctx) => {
      ctx.fillStyle = '#5C3A28';
      ctx.fillRect(1, 1, 14, 12);
      ctx.fillStyle = '#FFF5E8';
      ctx.fillRect(3, 3, 10, 8);
      ctx.fillStyle = '#2B3661';
      ctx.fillRect(3, 3, 10, 8);
      ctx.fillStyle = '#FFF2B8';
      ctx.fillRect(8, 4, 3, 3);
      ctx.fillRect(5, 6, 1, 1);
    });

    make('prop_bedside_lamp', 14, 18, (ctx) => {
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(4, 14, 6, 3);
      ctx.fillRect(6, 9, 2, 5);
      ctx.fillStyle = '#F5D8B8';
      ctx.fillRect(2, 2, 10, 7);
      ctx.fillRect(3, 1, 8, 2);
      ctx.fillStyle = '#FFF4CC';
      ctx.fillRect(4, 3, 6, 5);
    });

    make('prop_vinyl_player', 18, 16, (ctx) => {
      ctx.fillStyle = '#4A2C1E';
      ctx.fillRect(1, 6, 16, 9);
      ctx.fillStyle = '#9C6844';
      ctx.fillRect(2, 7, 14, 7);
      ctx.fillStyle = '#241F29';
      ctx.fillRect(3, 3, 10, 6);
      ctx.fillStyle = '#E87A98';
      ctx.fillRect(7, 5, 2, 2);
      ctx.fillStyle = '#E8CFA7';
      ctx.fillRect(13, 4, 2, 4);
    });

    make('prop_cat_cushion', 18, 12, (ctx) => {
      ctx.fillStyle = '#B89BD6';
      ctx.fillRect(2, 3, 14, 8);
      ctx.fillRect(1, 5, 16, 5);
      ctx.fillStyle = '#D8C8F0';
      ctx.fillRect(3, 3, 12, 5);
      ctx.fillStyle = '#FFF0D8';
      ctx.fillRect(5, 4, 7, 4);
      ctx.fillRect(6, 3, 1, 1);
      ctx.fillRect(9, 3, 1, 1);
    });

    make('prop_candle', 10, 14, (ctx) => {
      ctx.fillStyle = '#7A543E';
      ctx.fillRect(2, 11, 6, 2);
      ctx.fillStyle = '#FFF5E0';
      ctx.fillRect(3, 5, 4, 6);
      ctx.fillStyle = '#E8D0B0';
      ctx.fillRect(5, 6, 2, 5);
    });

    make('prop_fern_pot', 14, 18, (ctx) => {
      ctx.fillStyle = '#A85F42';
      ctx.fillRect(4, 11, 6, 6);
      ctx.fillStyle = '#C97B59';
      ctx.fillRect(3, 10, 8, 2);
      ctx.fillStyle = '#3F7D58';
      ctx.fillRect(2, 5, 4, 5);
      ctx.fillRect(8, 5, 4, 5);
      ctx.fillRect(5, 2, 4, 8);
      ctx.fillStyle = '#6FB585';
      ctx.fillRect(3, 4, 2, 3);
      ctx.fillRect(9, 4, 2, 3);
      ctx.fillRect(6, 2, 2, 4);
    });

    make('prop_flower_tuft', 12, 10, (ctx) => {
      ctx.fillStyle = '#4B8258';
      ctx.fillRect(3, 6, 1, 4);
      ctx.fillRect(6, 5, 1, 5);
      ctx.fillRect(9, 6, 1, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, 4, 3, 3);
      ctx.fillRect(5, 2, 3, 3);
      ctx.fillRect(8, 4, 3, 3);
      ctx.fillStyle = '#FFE478';
      ctx.fillRect(3, 5, 1, 1);
      ctx.fillRect(6, 3, 1, 1);
      ctx.fillRect(9, 5, 1, 1);
    });

    make('prop_berry_bush', 22, 16, (ctx) => {
      ctx.fillStyle = 'rgba(26, 44, 32, 0.35)';
      ctx.fillRect(2, 12, 18, 3);
      ctx.fillStyle = '#2B5B40';
      ctx.fillRect(2, 5, 18, 9);
      ctx.fillRect(4, 2, 14, 11);
      ctx.fillStyle = '#4B8A5B';
      ctx.fillRect(4, 3, 14, 8);
      ctx.fillStyle = '#6FB57C';
      ctx.fillRect(6, 3, 8, 4);
      ctx.fillStyle = '#E65C7C';
      ctx.fillRect(6, 6, 2, 2);
      ctx.fillRect(13, 5, 2, 2);
      ctx.fillRect(10, 9, 2, 2);
      ctx.fillRect(16, 8, 2, 2);
    });

    make('prop_mushroom_cluster', 14, 10, (ctx) => {
      ctx.fillStyle = '#F5E8D8';
      ctx.fillRect(3, 6, 2, 3);
      ctx.fillRect(9, 5, 2, 4);
      ctx.fillStyle = '#E6677D';
      ctx.fillRect(1, 3, 6, 3);
      ctx.fillRect(7, 2, 6, 3);
      ctx.fillStyle = '#FFF5F0';
      ctx.fillRect(2, 3, 1, 1);
      ctx.fillRect(5, 4, 1, 1);
      ctx.fillRect(9, 2, 1, 1);
    });

    make('prop_signpost', 18, 22, (ctx) => {
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(8, 8, 3, 13);
      ctx.fillStyle = '#7A4E36';
      ctx.fillRect(9, 8, 1, 12);
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(2, 3, 14, 7);
      ctx.fillRect(15, 5, 2, 3);
      ctx.fillStyle = '#C9966B';
      ctx.fillRect(3, 4, 12, 5);
      ctx.fillStyle = '#E8CFA7';
      ctx.fillRect(4, 5, 8, 2);
    });

    make('prop_cattail_reeds', 14, 22, (ctx) => {
      ctx.fillStyle = '#2B5B4A';
      ctx.fillRect(3, 6, 2, 16);
      ctx.fillRect(7, 3, 2, 19);
      ctx.fillRect(10, 9, 2, 13);
      ctx.fillStyle = '#48886A';
      ctx.fillRect(3, 7, 1, 10);
      ctx.fillRect(7, 4, 1, 11);
      ctx.fillStyle = '#5C3A28';
      ctx.fillRect(2, 3, 4, 6);
      ctx.fillRect(6, 1, 4, 6);
    });

    make('prop_dock_piling', 10, 14, (ctx) => {
      ctx.fillStyle = 'rgba(14, 20, 44, 0.45)';
      ctx.fillRect(1, 10, 8, 3);
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(2, 2, 6, 10);
      ctx.fillStyle = '#7A4E36';
      ctx.fillRect(3, 3, 4, 8);
      ctx.fillStyle = '#B87E55';
      ctx.fillRect(3, 2, 4, 2);
    });

    make('prop_rope_coil', 12, 8, (ctx) => {
      ctx.fillStyle = '#9C784E';
      ctx.fillRect(2, 2, 8, 5);
      ctx.fillStyle = '#D9B682';
      ctx.fillRect(3, 1, 6, 4);
      ctx.fillStyle = '#7A5B36';
      ctx.fillRect(5, 3, 2, 1);
    });

    make('prop_stone_lantern', 14, 20, (ctx) => {
      ctx.fillStyle = 'rgba(14, 20, 44, 0.35)';
      ctx.fillRect(2, 16, 10, 3);
      ctx.fillStyle = '#5B6275';
      ctx.fillRect(5, 11, 4, 6);
      ctx.fillRect(2, 3, 10, 3);
      ctx.fillRect(4, 1, 6, 2);
      ctx.fillStyle = '#8F96A8';
      ctx.fillRect(3, 4, 8, 2);
      ctx.fillStyle = '#FFE4A6';
      ctx.fillRect(4, 6, 6, 5);
      ctx.fillStyle = '#FFF9D6';
      ctx.fillRect(5, 7, 4, 3);
    });

    make('prop_moon_mushroom', 14, 10, (ctx) => {
      ctx.fillStyle = '#D8E4F5';
      ctx.fillRect(3, 6, 2, 3);
      ctx.fillRect(9, 5, 2, 4);
      ctx.fillStyle = '#9BC4F5';
      ctx.fillRect(1, 3, 6, 3);
      ctx.fillRect(7, 2, 6, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, 3, 1, 1);
      ctx.fillRect(9, 2, 1, 1);
    });

    make('prop_sakura_arch', 64, 42, (ctx) => {
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(4, 14, 6, 27);
      ctx.fillRect(54, 14, 6, 27);
      ctx.fillStyle = '#8C583B';
      ctx.fillRect(5, 15, 4, 25);
      ctx.fillRect(55, 15, 4, 25);
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(2, 8, 60, 6);
      ctx.fillStyle = '#B87E55';
      ctx.fillRect(4, 9, 56, 4);
      const puffs = [
        [8, 4, 14, 10],
        [20, 2, 16, 11],
        [34, 3, 16, 10],
        [46, 4, 14, 10],
      ];
      for (const [px, py, pw, ph] of puffs) {
        ctx.fillStyle = '#E89AB4';
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = '#F7C6D6';
        ctx.fillRect(px + 2, py + 1, pw - 4, ph - 4);
        ctx.fillStyle = '#FFF0F5';
        ctx.fillRect(px + 4, py + 2, 4, 2);
      }
    });

    make('prop_petal_fountain', 32, 22, (ctx) => {
      ctx.fillStyle = 'rgba(26, 18, 38, 0.35)';
      ctx.fillRect(2, 16, 28, 5);
      ctx.fillStyle = '#6E7282';
      ctx.fillRect(2, 6, 28, 13);
      ctx.fillRect(5, 3, 22, 16);
      ctx.fillStyle = '#A8AEB8';
      ctx.fillRect(4, 6, 24, 11);
      ctx.fillStyle = '#7AA8D6';
      ctx.fillRect(6, 7, 20, 8);
      ctx.fillStyle = '#B8D8F5';
      ctx.fillRect(9, 8, 14, 5);
      ctx.fillStyle = '#FFB8CE';
      ctx.fillRect(10, 10, 2, 2);
      ctx.fillRect(19, 9, 2, 2);
      ctx.fillStyle = '#FFF0F5';
      ctx.fillRect(14, 11, 2, 1);
    });

    make('prop_paper_lantern', 12, 22, (ctx) => {
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(5, 6, 2, 15);
      ctx.fillStyle = '#FFB6C9';
      ctx.fillRect(2, 2, 8, 8);
      ctx.fillStyle = '#FFF0D4';
      ctx.fillRect(3, 3, 6, 6);
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(3, 1, 6, 1);
      ctx.fillRect(3, 10, 6, 1);
    });

    make('prop_petal_pile', 16, 10, (ctx) => {
      ctx.fillStyle = '#F2B1C7';
      ctx.fillRect(2, 3, 3, 2);
      ctx.fillRect(8, 2, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillRect(5, 6, 2, 2);
      ctx.fillStyle = '#FFE3EC';
      ctx.fillRect(3, 3, 1, 1);
      ctx.fillRect(9, 2, 1, 1);
    });
  }

  public destroy(): void {
    for (const tw of this.tweens) {
      try {
        tw.stop();
        tw.remove();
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
  }
}
