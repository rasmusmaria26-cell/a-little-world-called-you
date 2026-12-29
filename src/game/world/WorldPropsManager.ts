import Phaser from 'phaser';
import type { AreaId } from '../../shared/types.ts';

/**
 * Adds rich, cohesive 8-bit pixel-art environmental clutter & gentle idle
 * life animations across all four areas (zero collision blockers on paths,
 * zero external downloads, 100% leak-free cleanup in destroy()).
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
    // Soft woven pastel rug grounding the center of the bedroom (depth 1)
    const rug = scene.add.image(192, 132, 'prop_bedroom_rug');
    rug.setDepth(1);
    this.objects.push(rug);

    // Framed pixel wall art mounted neatly along the north wall
    const frameA = scene.add.image(148, 28, 'prop_wall_frame');
    frameA.setDepth(2);
    const frameB = scene.add.image(236, 28, 'prop_wall_frame_b');
    frameB.setDepth(2);
    this.objects.push(frameA, frameB);

    // Bedside lamp with pulsing warm amber halo
    const lamp = scene.add.image(76, 62, 'prop_bedside_lamp');
    lamp.setDepth(64);
    const lampGlow = scene.add.circle(76, 56, 20, 0xffd580, 0.22);
    lampGlow.setBlendMode(Phaser.BlendModes.ADD);
    lampGlow.setDepth(4);
    this.objects.push(lamp, lampGlow);
    this.tweens.push(
      scene.tweens.add({
        targets: lampGlow,
        alpha: { from: 0.14, to: 0.28 },
        scale: { from: 0.94, to: 1.08 },
        duration: 2100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // Cozy vinyl record player with gently spinning glint
    const vinyl = scene.add.image(286, 64, 'prop_vinyl_player');
    vinyl.setDepth(66);
    const discGlint = scene.add.circle(283, 60, 1.5, 0xe8d8f5, 0.8);
    discGlint.setDepth(67);
    this.objects.push(vinyl, discGlint);
    this.tweens.push(
      scene.tweens.add({
        targets: discGlint,
        x: { from: 282, to: 287 },
        alpha: { from: 0.3, to: 0.95 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    // Cute plush cat cushion curled peacefully beside the rug
    const cushion = scene.add.image(154, 152, 'prop_cat_cushion');
    cushion.setDepth(150);
    this.objects.push(cushion);

    // Flickering warm candle on the right shelf area
    const candle = scene.add.image(316, 118, 'prop_candle');
    candle.setDepth(118);
    const flame = scene.add.circle(316, 111, 1.6, 0xfff0a6, 0.95);
    flame.setDepth(119);
    const candleHalo = scene.add.circle(316, 112, 12, 0xffcf70, 0.2);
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

    // Lush leafy potted plants adding cozy warmth to corners
    const plants: Array<[number, number]> = [
      [44, 198],
      [338, 198],
      [252, 64],
    ];
    for (const [px, py] of plants) {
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
    // Swaying wildflower tufts across sunny clearings
    const tufts: Array<[number, number, number]> = [
      [112, 112, 0xf5b6cc],
      [148, 148, 0xffe89e],
      [212, 108, 0xd8c8f0],
      [268, 134, 0xffffff],
      [318, 114, 0xf5b6cc],
      [378, 142, 0xffe89e],
      [432, 106, 0xd8c8f0],
      [486, 138, 0xffffff],
      [126, 268, 0xffe89e],
      [182, 312, 0xf5b6cc],
      [246, 294, 0xffffff],
      [364, 316, 0xf5b6cc],
      [428, 286, 0xffe89e],
      [496, 304, 0xd8c8f0],
      [548, 248, 0xf5b6cc],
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
          rotation: { from: -0.08, to: 0.08 },
          duration: 1900 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }

    // Lush berry bushes tucked gently beside trees & edges
    const bushes: Array<[number, number]> = [
      [108, 78],
      [294, 84],
      [476, 86],
      [112, 326],
      [316, 338],
      [512, 332],
    ];
    for (const [bx, by] of bushes) {
      const bush = scene.add.image(bx, by, 'prop_berry_bush');
      bush.setDepth(Math.round(by));
      this.objects.push(bush);
    }

    // Cute fairy mushroom rings with subtle warm shimmer
    const shrooms: Array<[number, number]> = [
      [96, 118],
      [186, 282],
      [362, 198],
      [538, 178],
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

    // Wooden signpost near the east meadow gate pointing to Moonlight Lake
    const sign = scene.add.image(568, 176, 'prop_signpost');
    sign.setDepth(176);
    this.objects.push(sign);
  }

  private buildLakeProps(scene: Phaser.Scene): void {
    // Swaying shoreline cattail reeds framing the west & east lake banks
    const reeds: Array<[number, number]> = [
      [252, 68],
      [252, 116],
      [252, 174],
      [252, 294],
      [252, 344],
      [436, 66],
      [436, 112],
      [436, 176],
      [436, 286],
      [436, 352],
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

    // Wooden dock pilings & coiled rope beside the Moonlight Boat dock!
    const pilingTop = scene.add.image(244, 134, 'prop_dock_piling');
    pilingTop.setDepth(134);
    const pilingBot = scene.add.image(244, 170, 'prop_dock_piling');
    pilingBot.setDepth(170);
    const rope = scene.add.image(236, 136, 'prop_rope_coil');
    rope.setDepth(133);
    this.objects.push(pilingTop, pilingBot, rope);

    // Traditional glowing stone lanterns along the quiet shores
    const lanterns: Array<[number, number]> = [
      [212, 112],
      [464, 112],
      [212, 292],
      [464, 292],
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

    // Glowing moon mushrooms nestled beside the pines
    const moonShrooms: Array<[number, number]> = [
      [112, 126],
      [538, 128],
      [148, 326],
      [512, 316],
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
    // Romantic sakura trellis archway framing the approach to the hero cherry tree
    const arch = scene.add.image(288, 224, 'prop_sakura_arch');
    arch.setOrigin(0.5, 0.85);
    arch.setDepth(214);
    this.objects.push(arch);

    // Matching cute mini koi/petal fountain basin on the courtyard's east lawn
    const fountain = scene.add.image(424, 198, 'prop_petal_fountain');
    fountain.setDepth(196);
    this.objects.push(fountain);
    for (let i = 0; i < 2; i += 1) {
      const ripple = scene.add.ellipse(424, 198, 10, 5);
      ripple.setStrokeStyle(0.9, 0xffe6f0, 0.55);
      ripple.setDepth(197);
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

    // Glowing paper lantern posts flanking the petal pathway
    const posts: Array<[number, number]> = [
      [252, 266],
      [324, 266],
      [252, 186],
      [324, 186],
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

    // Extra soft fallen sakura petal clusters tucked around the courtyard
    const clusters: Array<[number, number]> = [
      [152, 212],
      [182, 294],
      [372, 296],
      [406, 264],
      [216, 152],
      [360, 152],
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

    make('prop_bedroom_rug', 64, 40, (ctx) => {
      ctx.fillStyle = '#E8AFC0';
      ctx.fillRect(3, 3, 58, 34);
      ctx.fillStyle = '#F5D8DB';
      ctx.fillRect(6, 6, 52, 28);
      ctx.fillStyle = '#FFF5EE';
      ctx.fillRect(10, 10, 44, 20);
      ctx.fillStyle = '#D896AB';
      ctx.fillRect(28, 16, 8, 8);
      ctx.fillStyle = '#F2C5D3';
      ctx.fillRect(30, 18, 4, 4);
      // Cream fringe along left & right edges
      ctx.fillStyle = '#F5E6D3';
      for (let y = 5; y < 36; y += 4) {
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
      // Cute curled sleeping cream cat shape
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
      // Rosy berries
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
      // Wooden trellis pillars
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(4, 14, 6, 27);
      ctx.fillRect(54, 14, 6, 27);
      ctx.fillStyle = '#8C583B';
      ctx.fillRect(5, 15, 4, 25);
      ctx.fillRect(55, 15, 4, 25);
      // Curved top crossbeam
      ctx.fillStyle = '#3B231A';
      ctx.fillRect(2, 8, 60, 6);
      ctx.fillStyle = '#B87E55';
      ctx.fillRect(4, 9, 56, 4);
      // Lush pink cherry blossoms draped over top!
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
      // Clear blue-lavender basin water
      ctx.fillStyle = '#7AA8D6';
      ctx.fillRect(6, 7, 20, 8);
      ctx.fillStyle = '#B8D8F5';
      ctx.fillRect(9, 8, 14, 5);
      // Floating pink sakura petals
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
