import Phaser from 'phaser';
import { AREAS, TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITESHEET_FRAMES, SPRITE_KEYS, TILE_INDEX } from '../assets/assetConfig.ts';
import type { AreaMapDefinition } from './types.ts';

interface MirroredActor {
  source: Phaser.GameObjects.Sprite;
  reflection: Phaser.GameObjects.Sprite;
  baseAlpha: number;
}

interface ShimmerGlint {
  sprite: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
  ampX: number;
  baseAlpha: number;
}

/**
 * Adds filmic depth and living world motion on top of every area:
 * 1. Ambient Occlusion (AO) baked per area into a single cached canvas texture
 *    darkening every edge, corner, wall seam, furniture gap, and shoreline.
 * 2. Atmospheric Scattering gradient texture (sun/moon Rayleigh + Mie glow).
 * 3. Planar Reflections mirrored inside water (Lake) and softly on polished
 *    stone/wood (Garden petal path & Bedroom sunlit floor), with wave ripples.
 * 4. Living world micro-animations (water glints, drifting mist, breeze shadows,
 *    expanding water rock rings, warm flame flicker).
 */
export class WorldAtmosphere {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private glints: ShimmerGlint[] = [];
  private mirroredActors: MirroredActor[] = [];
  private reflectionMask: Phaser.Display.Masks.GeometryMask | null = null;
  private reflectionMaskGraphics: Phaser.GameObjects.Graphics | null = null;
  private texturesCreated: string[] = [];
  private elapsedMs = 0;

  private currentAreaId: AreaId = 'bedroom';
  private waterTileSet = new Set<string>();
  private reflectiveTileSet = new Set<string>();

  public buildForArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition,
    player: Phaser.GameObjects.Sprite | null,
    companion: Phaser.GameObjects.Sprite | null
  ): void {
    this.destroy(scene);
    this.currentAreaId = areaId;
    this.elapsedMs = 0;

    const area = AREAS[areaId];
    const width = area.widthPx;
    const height = area.heightPx;

    this.indexReflectiveTiles(areaId, mapDef);

    // 1. Baked Ambient Occlusion layer (single draw call, right above ground)
    this.buildAmbientOcclusion(scene, areaId, mapDef, width, height);

    // 2. Planar Reflections (clipped to water / wet stone)
    this.buildPlanarReflections(scene, areaId, mapDef, player, companion);

    // 3. Atmospheric Scattering sky/sun/moon color gradient overlay
    this.buildAtmosphericScattering(scene, areaId, width, height);

    // 4. Living area micro-animations (glints, mist, breeze shadows, ripples)
    this.buildLivingDetails(scene, areaId, mapDef, width, height);
  }

  public syncActors(
    scene: Phaser.Scene,
    player: Phaser.GameObjects.Sprite | null,
    companion: Phaser.GameObjects.Sprite | null
  ): void {
    if (this.currentAreaId !== 'lake' && this.currentAreaId !== 'garden') {
      return;
    }

    const activeSources = [player, companion].filter(
      (s): s is Phaser.GameObjects.Sprite => s !== null && s.active
    );

    // Remove stale reflections
    this.mirroredActors = this.mirroredActors.filter((entry) => {
      if (!entry.source.active || !activeSources.includes(entry.source)) {
        try {
          entry.reflection.destroy();
        } catch {
          // Ignore cleanup errors.
        }
        return false;
      }
      return true;
    });

    // Add missing reflections for player / companion
    for (const source of activeSources) {
      if (this.mirroredActors.some((m) => m.source === source)) continue;
      const baseAlpha = this.currentAreaId === 'lake' ? 0.36 : 0.14;
      const refl = scene.add.sprite(source.x, source.y + 16, source.texture.key, 0);
      refl.setOrigin(0.5, 0.25);
      refl.setScale(1, -0.82);
      refl.setAlpha(baseAlpha);
      refl.setTint(this.currentAreaId === 'lake' ? 0xb4cdf5 : 0xf2dce4);
      refl.setDepth(this.currentAreaId === 'lake' ? 3 : 2);
      if (this.reflectionMask) {
        refl.setMask(this.reflectionMask);
      }
      this.objects.push(refl);
      this.mirroredActors.push({ source, reflection: refl, baseAlpha });
    }
  }

  public update(deltaMs: number): void {
    this.elapsedMs += deltaMs;
    const t = this.elapsedMs / 1000;

    // Update mirrored actor reflections with subtle horizontal water ripple
    for (const entry of this.mirroredActors) {
      const { source, reflection, baseAlpha } = entry;
      if (!source.active || !reflection.active) continue;

      const wave =
        this.currentAreaId === 'lake' ? Math.sin(t * 3.2 + source.y * 0.08) * 1.15 : 0;
      reflection.setPosition(source.x + wave, source.y + 14);
      reflection.setFrame(source.frame.name);

      // Gently fade reflection alpha as wave shimmers
      const shimmer =
        this.currentAreaId === 'lake' ? 0.85 + 0.15 * Math.sin(t * 4.1 + source.x * 0.05) : 1;
      reflection.setAlpha(baseAlpha * shimmer);
    }

    // Update twinkling water glints
    for (const g of this.glints) {
      if (!g.sprite.active) continue;
      const s = 0.5 + 0.5 * Math.sin(t * g.speed + g.phase);
      g.sprite.x = g.baseX + Math.sin(t * (g.speed * 0.6) + g.phase) * g.ampX;
      g.sprite.setAlpha(g.baseAlpha * (0.2 + 0.8 * s * s));
    }
  }

  private indexReflectiveTiles(areaId: AreaId, mapDef: AreaMapDefinition): void {
    this.waterTileSet.clear();
    this.reflectiveTileSet.clear();
    if (areaId === 'lake') {
      const T = TILE_INDEX.lake;
      for (let r = 0; r < mapDef.rows; r += 1) {
        for (let c = 0; c < mapDef.cols; c += 1) {
          const id = mapDef.groundData[r][c];
          if (id === T.WATER_A || id === T.WATER_B || id === T.WATER_ROCK) {
            this.waterTileSet.add(`${c},${r}`);
          }
        }
      }
    } else if (areaId === 'garden') {
      const T = TILE_INDEX.garden;
      for (let r = 0; r < mapDef.rows; r += 1) {
        for (let c = 0; c < mapDef.cols; c += 1) {
          const id = mapDef.groundData[r][c];
          if (id === T.PETAL_PATH) {
            this.reflectiveTileSet.add(`${c},${r}`);
          }
        }
      }
    }
  }

  private buildAmbientOcclusion(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition,
    width: number,
    height: number
  ): void {
    const key = `alwcy_ao_${areaId}`;
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return;
    this.texturesCreated.push(key);

    const ctx = tex.getContext();
    ctx.clearRect(0, 0, width, height);

    const solidSet = new Set<number>(mapDef.solidTileIndices);
    const { rows, cols, groundData } = mapDef;

    const isSolid = (c: number, r: number): boolean => {
      if (r < 0 || c < 0 || r >= rows || c >= cols) return true;
      return solidSet.has(groundData[r][c]);
    };

    const aoRgb =
      areaId === 'lake'
        ? '14, 18, 36'
        : areaId === 'garden'
          ? '42, 24, 40'
          : areaId === 'bedroom'
            ? '38, 22, 14'
            : '22, 38, 26';

    const strength =
      areaId === 'bedroom'
        ? 0.3
        : areaId === 'lake'
          ? 0.32
          : areaId === 'meadow'
            ? 0.18
            : 0.24;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (isSolid(c, r)) continue;

        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        const n = isSolid(c, r - 1);
        const s = isSolid(c, r + 1);
        const w = isSolid(c - 1, r);
        const e = isSolid(c + 1, r);
        const nw = isSolid(c - 1, r - 1);
        const ne = isSolid(c + 1, r - 1);
        const sw = isSolid(c - 1, r + 1);
        const se = isSolid(c + 1, r + 1);

        // Edge contact AO strips (soft multi-step pixel-friendly falloff)
        if (n) {
          const g = ctx.createLinearGradient(0, y, 0, y + 8);
          g.addColorStop(0, `rgba(${aoRgb}, ${strength})`);
          g.addColorStop(1, `rgba(${aoRgb}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x, y, TILE_SIZE, 8);
        }
        if (s) {
          const g = ctx.createLinearGradient(0, y + TILE_SIZE, 0, y + TILE_SIZE - 5);
          g.addColorStop(0, `rgba(${aoRgb}, ${strength * 0.72})`);
          g.addColorStop(1, `rgba(${aoRgb}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x, y + TILE_SIZE - 5, TILE_SIZE, 5);
        }
        if (w) {
          const g = ctx.createLinearGradient(x, 0, x + 6, 0);
          g.addColorStop(0, `rgba(${aoRgb}, ${strength * 0.85})`);
          g.addColorStop(1, `rgba(${aoRgb}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x, y, 6, TILE_SIZE);
        }
        if (e) {
          const g = ctx.createLinearGradient(x + TILE_SIZE, 0, x + TILE_SIZE - 6, 0);
          g.addColorStop(0, `rgba(${aoRgb}, ${strength * 0.85})`);
          g.addColorStop(1, `rgba(${aoRgb}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x + TILE_SIZE - 6, y, 6, TILE_SIZE);
        }

        // Extra corner occlusion pockets where walls/objects meet
        const drawCorner = (cx: number, cy: number) => {
          const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 7);
          cg.addColorStop(0, `rgba(${aoRgb}, ${strength * 0.95})`);
          cg.addColorStop(1, `rgba(${aoRgb}, 0)`);
          ctx.fillStyle = cg;
          ctx.fillRect(cx - 7, cy - 7, 14, 14);
        };
        if (nw && !n && !w) drawCorner(x, y);
        if (ne && !n && !e) drawCorner(x + TILE_SIZE, y);
        if (sw && !s && !w) drawCorner(x, y + TILE_SIZE);
        if (se && !s && !e) drawCorner(x + TILE_SIZE, y + TILE_SIZE);
        if (n && w) drawCorner(x, y);
        if (n && e) drawCorner(x + TILE_SIZE, y);
        if (s && w) drawCorner(x, y + TILE_SIZE);
        if (s && e) drawCorner(x + TILE_SIZE, y + TILE_SIZE);
      }
    }

    // Soft ambient room/perimeter vignette baked right in
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(${aoRgb}, ${areaId === 'lake' ? 0.32 : 0.18})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    tex.refresh();

    const aoImage = scene.add.image(width / 2, height / 2, key);
    aoImage.setDepth(2);
    this.objects.push(aoImage);
  }

  private buildPlanarReflections(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition,
    player: Phaser.GameObjects.Sprite | null,
    companion: Phaser.GameObjects.Sprite | null
  ): void {
    const maskTiles = areaId === 'lake' ? this.waterTileSet : this.reflectiveTileSet;
    if (maskTiles.size === 0) {
      // Subtle floor sheen reflection for Bedroom sunlit windows
      if (areaId === 'bedroom') {
        const sheenA = scene.add.rectangle(5.5 * 16 + 8, 56, 26, 20, 0xffeab8, 0.08);
        const sheenB = scene.add.rectangle(17.5 * 16 + 8, 56, 26, 20, 0xffeab8, 0.08);
        sheenA.setBlendMode(Phaser.BlendModes.ADD).setDepth(3);
        sheenB.setBlendMode(Phaser.BlendModes.ADD).setDepth(3);
        this.objects.push(sheenA, sheenB);
      }
      return;
    }

    // Build geometry mask covering only water (Lake) or wet/polished stone (Garden)
    const g = scene.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0xffffff, 1);
    for (const coord of maskTiles) {
      const [cs, rs] = coord.split(',');
      g.fillRect(Number(cs) * TILE_SIZE, Number(rs) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
    this.reflectionMaskGraphics = g;
    this.reflectionMask = g.createGeometryMask();

    // Mirror shore lanterns into the Moonlight Lake water!
    if (areaId === 'lake' && mapDef.lanternLights) {
      for (const light of mapDef.lanternLights) {
        const refl = scene.add.ellipse(light.x, light.y + 18, 12, 24, 0xffe3a1, 0.22);
        refl.setBlendMode(Phaser.BlendModes.ADD);
        refl.setDepth(3);
        refl.setMask(this.reflectionMask);
        this.objects.push(refl);

        const shimmer = scene.tweens.add({
          targets: refl,
          scaleX: { from: 0.85, to: 1.25 },
          alpha: { from: 0.14, to: 0.3 },
          duration: 1500 + Math.floor(Math.random() * 900),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.tweens.push(shimmer);
      }
    }

    // Mirror the lush cherry blossom tree soft pink glow on the Garden courtyard path
    if (areaId === 'garden') {
      const treeRefl = scene.add.ellipse(288, 178, 56, 26, 0xf5c4d4, 0.18);
      treeRefl.setBlendMode(Phaser.BlendModes.ADD);
      treeRefl.setDepth(2);
      treeRefl.setMask(this.reflectionMask);
      this.objects.push(treeRefl);
    }

    this.syncActors(scene, player, companion);
  }

  private buildAtmosphericScattering(
    scene: Phaser.Scene,
    areaId: AreaId,
    width: number,
    height: number
  ): void {
    const key = `alwcy_scatter_${areaId}`;
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return;
    this.texturesCreated.push(key);

    const ctx = tex.getContext();
    ctx.clearRect(0, 0, width, height);

    if (areaId === 'meadow') {
      // Subtle golden-hour Rayleigh/Mie atmospheric scattering from upper-right sun
      const sunGrad = ctx.createRadialGradient(
        width * 0.88,
        height * 0.08,
        12,
        width * 0.88,
        height * 0.08,
        width * 0.88
      );
      sunGrad.addColorStop(0.0, 'rgba(255, 238, 186, 0.16)');
      sunGrad.addColorStop(0.32, 'rgba(255, 198, 140, 0.08)');
      sunGrad.addColorStop(0.68, 'rgba(232, 175, 192, 0.03)');
      sunGrad.addColorStop(1.0, 'rgba(130, 178, 198, 0.0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);
    } else if (areaId === 'lake') {
      // Crisp silver-lavender moonlit atmospheric scattering near upper-center moon
      const moonGrad = ctx.createRadialGradient(
        width * 0.51,
        height * 0.06,
        14,
        width * 0.51,
        height * 0.06,
        width * 0.65
      );
      moonGrad.addColorStop(0.0, 'rgba(216, 232, 255, 0.16)');
      moonGrad.addColorStop(0.35, 'rgba(145, 172, 224, 0.08)');
      moonGrad.addColorStop(0.7, 'rgba(196, 160, 218, 0.03)');
      moonGrad.addColorStop(1.0, 'rgba(26, 36, 68, 0.0)');
      ctx.fillStyle = moonGrad;
      ctx.fillRect(0, 0, width, height);
    } else if (areaId === 'garden') {
      // Subtle horizon sunset-to-twilight scatter (kept delicate so center never washes out!)
      const duskGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.05,
        12,
        width * 0.5,
        height * 0.05,
        width * 0.62
      );
      duskGrad.addColorStop(0.0, 'rgba(255, 198, 168, 0.13)');
      duskGrad.addColorStop(0.38, 'rgba(222, 146, 182, 0.07)');
      duskGrad.addColorStop(0.72, 'rgba(136, 114, 176, 0.03)');
      duskGrad.addColorStop(1.0, 'rgba(42, 28, 56, 0.0)');
      ctx.fillStyle = duskGrad;
      ctx.fillRect(0, 0, width, height);
    } else {
      // Cozy soft morning window atmospheric scatter inside The Little Bedroom
      const morningGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.05,
        10,
        width * 0.5,
        height * 0.05,
        width * 0.68
      );
      morningGrad.addColorStop(0.0, 'rgba(255, 232, 182, 0.14)');
      morningGrad.addColorStop(0.45, 'rgba(244, 190, 146, 0.05)');
      morningGrad.addColorStop(1.0, 'rgba(110, 92, 128, 0.0)');
      ctx.fillStyle = morningGrad;
      ctx.fillRect(0, 0, width, height);
    }

    tex.refresh();

    const scatter = scene.add.image(width / 2, height / 2, key);
    scatter.setBlendMode(Phaser.BlendModes.SCREEN);
    scatter.setDepth(955);
    this.objects.push(scatter);

    const breathe = scene.tweens.add({
      targets: scatter,
      alpha: { from: 0.78, to: 1.0 },
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.push(breathe);
  }

  private buildLivingDetails(
    scene: Phaser.Scene,
    areaId: AreaId,
    mapDef: AreaMapDefinition,
    width: number,
    height: number
  ): void {
    if (areaId === 'lake') {
      // Sparkling moonlit water surface glints
      const T = TILE_INDEX.lake;
      let count = 0;
      for (let r = 2; r <= 25; r += 1) {
        for (let c = 16; c <= 26; c += 1) {
          if (mapDef.groundData[r][c] !== T.WATER_A && mapDef.groundData[r][c] !== T.WATER_B) {
            continue;
          }
          if ((r * 7 + c * 13) % 5 !== 0) continue;
          const gx = c * 16 + ((r * 5) % 12) + 2;
          const gy = r * 16 + ((c * 7) % 10) + 3;
          const glint = scene.add.rectangle(gx, gy, 4 + (count % 3), 1, 0xe8f0ff, 0.7);
          glint.setBlendMode(Phaser.BlendModes.ADD);
          glint.setDepth(3);
          this.objects.push(glint);
          this.glints.push({
            sprite: glint,
            baseX: gx,
            baseY: gy,
            phase: count * 0.9,
            speed: 1.8 + (count % 4) * 0.45,
            ampX: 1.8,
            baseAlpha: 0.65,
          });
          count += 1;
        }
      }

      // Animated gentle moonlit shoreline foam strips where water meets grass banks
      const foamEdges: Phaser.GameObjects.Rectangle[] = [];
      for (let r = 2; r <= 25; r += 1) {
        for (let c = 16; c <= 26; c += 1) {
          const id = mapDef.groundData[r][c];
          if (id !== T.WATER_A && id !== T.WATER_B) continue;
          const isWater = (cc: number, rr: number) => {
            if (rr < 0 || cc < 0 || rr >= mapDef.rows || cc >= mapDef.cols) return false;
            const nid = mapDef.groundData[rr][cc];
            return nid === T.WATER_A || nid === T.WATER_B || nid === T.WATER_ROCK || nid === T.BRIDGE_DECK;
          };
          if (!isWater(c - 1, r)) {
            const f = scene.add.rectangle(c * 16 + 1, r * 16 + 8, 2, 12, 0xd8e8ff, 0.22);
            f.setDepth(2);
            this.objects.push(f);
            foamEdges.push(f);
          }
          if (!isWater(c + 1, r)) {
            const f = scene.add.rectangle(c * 16 + 15, r * 16 + 8, 2, 12, 0xd8e8ff, 0.22);
            f.setDepth(2);
            this.objects.push(f);
            foamEdges.push(f);
          }
        }
      }
      if (foamEdges.length > 0) {
        this.tweens.push(
          scene.tweens.add({
            targets: foamEdges,
            alpha: { from: 0.1, to: 0.32 },
            duration: 1900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        );
      }

      // Soft expanding water ripple rings around lake rocks
      const rockCoords = [
        [19, 6],
        [23, 8],
        [18, 20],
        [24, 22],
      ];
      for (const [rc, rr] of rockCoords) {
        const ring = scene.add.ellipse(rc * 16 + 8, rr * 16 + 10, 12, 6);
        ring.setStrokeStyle(1, 0xbed4ff, 0.45);
        ring.setDepth(2);
        this.objects.push(ring);

        const ripple = scene.tweens.add({
          targets: ring,
          scaleX: { from: 0.9, to: 1.9 },
          scaleY: { from: 0.9, to: 1.75 },
          alpha: { from: 0.55, to: 0.0 },
          duration: 2400 + Math.floor(Math.random() * 800),
          repeat: -1,
          ease: 'Sine.easeOut',
        });
        this.tweens.push(ripple);
      }

      // Soft feathered drifting moonlit mist wisps skimming over the lake (no hard ellipse edges!)
      const mistKey = this.ensureSoftPuffTexture(scene, 'alwcy_soft_mist', 180, 64, '220, 230, 255', 0.14);
      for (let i = 0; i < 4; i += 1) {
        const startX = 260 + i * 24;
        const my = 80 + i * 82;
        const mist = scene.add.image(startX, my, mistKey);
        mist.setBlendMode(Phaser.BlendModes.SCREEN);
        mist.setDepth(956);
        this.objects.push(mist);

        const drift = scene.tweens.add({
          targets: mist,
          x: { from: startX - 28, to: startX + 42 },
          alpha: { from: 0.45, to: 1.0 },
          duration: 5200 + i * 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.tweens.push(drift);
      }
    } else if (areaId === 'meadow') {
      // Soft multi-puff feathered cloud shadows drawn BELOW characters/props (depth 4, zero hard edges!)
      const cloudKey = this.ensureSoftCloudShadowTexture(scene, 'alwcy_soft_cloud_shadow', 220, 96);
      for (let i = 0; i < 3; i += 1) {
        const cy = 96 + i * 116;
        const cloud = scene.add.image(-120, cy, cloudKey);
        cloud.setDepth(4);
        cloud.setAlpha(0.75);
        this.objects.push(cloud);

        const glide = scene.tweens.add({
          targets: cloud,
          x: { from: -140, to: width + 140 },
          duration: 18000 + i * 4800,
          delay: i * 3600,
          repeat: -1,
          ease: 'Linear',
        });
        this.tweens.push(glide);
      }

      // Sparkling sunlit flower glints
      const sparkleSpots = [
        [120, 118],
        [238, 92],
        [336, 174],
        [176, 304],
        [434, 294],
        [520, 126],
        [560, 240],
      ];
      sparkleSpots.forEach(([sx, sy], i) => {
        const sp = scene.add.image(
          sx,
          sy,
          SPRITE_KEYS.particles,
          SPRITESHEET_FRAMES.particles.sparkleFrame
        );
        sp.setScale(0.32);
        sp.setTint(0xfff5c0);
        sp.setBlendMode(Phaser.BlendModes.ADD);
        sp.setDepth(962);
        this.objects.push(sp);
        this.glints.push({
          sprite: sp,
          baseX: sx,
          baseY: sy,
          phase: i * 1.1,
          speed: 2.2,
          ampX: 0,
          baseAlpha: 0.72,
        });
      });
    } else if (areaId === 'garden') {
      // Twinkling blossom sparkles floating softly near the flowerbeds & path
      const spots = [
        [140, 278],
        [430, 278],
        [120, 148],
        [446, 148],
        [210, 212],
        [366, 212],
        [288, 120],
        [244, 150],
        [332, 150],
      ];
      spots.forEach(([sx, sy], i) => {
        const sp = scene.add.image(
          sx,
          sy,
          SPRITE_KEYS.particles,
          SPRITESHEET_FRAMES.particles.sparkleFrame
        );
        sp.setScale(0.38);
        sp.setTint(i % 2 === 0 ? 0xfff0c4 : 0xf5d8db);
        sp.setBlendMode(Phaser.BlendModes.ADD);
        sp.setDepth(962);
        this.objects.push(sp);
        this.glints.push({
          sprite: sp,
          baseX: sx,
          baseY: sy,
          phase: i * 0.85,
          speed: 2.0 + (i % 3) * 0.4,
          ampX: 1.5,
          baseAlpha: 0.8,
        });
      });

      // Soft feathered dusk breeze glow (no hard ellipse edges, kept below characters)
      const breezeKey = this.ensureSoftPuffTexture(scene, 'alwcy_soft_breeze', 240, 88, '232, 175, 192', 0.12);
      const breeze = scene.add.image(width / 2, height * 0.35, breezeKey);
      breeze.setBlendMode(Phaser.BlendModes.ADD);
      breeze.setDepth(4);
      this.objects.push(breeze);
      const drift = scene.tweens.add({
        targets: breeze,
        x: { from: width * 0.4, to: width * 0.6 },
        alpha: { from: 0.4, to: 1.0 },
        duration: 6000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.push(drift);
    }
  }

  private ensureSoftPuffTexture(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number,
    rgb: string,
    maxAlpha: number
  ): string {
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return key;
    this.texturesCreated.push(key);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(1, height / width);
    const r = width / 2;
    const cy = (height / 2) * (width / height);
    const grad = ctx.createRadialGradient(r, cy, r * 0.05, r, cy, r);
    grad.addColorStop(0.0, `rgba(${rgb}, ${maxAlpha})`);
    grad.addColorStop(0.45, `rgba(${rgb}, ${maxAlpha * 0.45})`);
    grad.addColorStop(0.78, `rgba(${rgb}, ${maxAlpha * 0.12})`);
    grad.addColorStop(1.0, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, width);
    ctx.restore();
    tex.refresh();
    return key;
  }

  private ensureSoftCloudShadowTexture(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number
  ): string {
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return key;
    this.texturesCreated.push(key);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, width, height);
    const puffs = [
      { cx: width * 0.34, cy: height * 0.56, r: height * 0.44, a: 0.045 },
      { cx: width * 0.52, cy: height * 0.46, r: height * 0.48, a: 0.052 },
      { cx: width * 0.68, cy: height * 0.56, r: height * 0.4, a: 0.04 },
    ];
    for (const p of puffs) {
      const grad = ctx.createRadialGradient(p.cx, p.cy, 2, p.cx, p.cy, p.r);
      grad.addColorStop(0.0, `rgba(34, 56, 46, ${p.a})`);
      grad.addColorStop(0.5, `rgba(34, 56, 46, ${p.a * 0.42})`);
      grad.addColorStop(1.0, 'rgba(34, 56, 46, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.refresh();
    return key;
  }

  public destroy(scene?: Phaser.Scene): void {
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
    this.glints = [];
    this.mirroredActors = [];

    if (this.reflectionMask) {
      try {
        this.reflectionMask.destroy();
      } catch {
        // Ignore mask cleanup errors.
      }
      this.reflectionMask = null;
    }

    if (this.reflectionMaskGraphics) {
      try {
        this.reflectionMaskGraphics.destroy();
      } catch {
        // Ignore graphics cleanup errors.
      }
      this.reflectionMaskGraphics = null;
    }

    if (scene) {
      for (const key of this.texturesCreated) {
        try {
          if (scene.textures.exists(key)) {
            scene.textures.remove(key);
          }
        } catch {
          // Ignore texture cleanup errors.
        }
      }
    }
    this.texturesCreated = [];
  }
}
