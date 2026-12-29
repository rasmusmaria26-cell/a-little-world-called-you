import Phaser from 'phaser';
import { AREA_GATES, TILE_SIZE } from '../../shared/areas.ts';
import type { AreaId } from '../../shared/types.ts';
import { SPRITESHEET_FRAMES, SPRITE_KEYS, TILE_INDEX } from '../assets/assetConfig.ts';
import { buildBedroomMapDefinition } from './areas/bedroom.ts';
import {
  GARDEN_CHERRY_TREE_POS,
  GARDEN_GIFT_POS,
  buildGardenMapDefinition,
} from './areas/garden.ts';
import { buildLakeMapDefinition } from './areas/lake.ts';
import { buildMeadowMapDefinition } from './areas/meadow.ts';
import type { AreaMapDefinition, BuiltAreaResult, GateRuntime, GiftRuntime } from './types.ts';

interface GateVisualSpec {
  tileCoords: Array<{ col: number; row: number }>;
  lockedTileIndex: number;
  openTileIndex: number;
}

function getGateVisualSpec(gateId: string): GateVisualSpec {
  switch (gateId) {
    case 'bedroom_to_meadow':
      return {
        tileCoords: [
          { col: 11, row: 15 },
          { col: 12, row: 15 },
        ],
        lockedTileIndex: TILE_INDEX.bedroom.DOOR_LOCKED,
        openTileIndex: TILE_INDEX.bedroom.DOOR_OPEN,
      };
    case 'meadow_to_bedroom':
      return {
        tileCoords: [
          { col: 0, row: 12 },
          { col: 0, row: 13 },
        ],
        lockedTileIndex: TILE_INDEX.meadow.PATH_DIRT,
        openTileIndex: TILE_INDEX.meadow.PATH_DIRT,
      };
    case 'meadow_to_lake':
      return {
        tileCoords: [
          { col: 39, row: 12 },
          { col: 39, row: 13 },
        ],
        lockedTileIndex: TILE_INDEX.meadow.GATE_LOCKED,
        openTileIndex: TILE_INDEX.meadow.GATE_OPEN,
      };
    case 'lake_to_meadow':
      return {
        tileCoords: [
          { col: 0, row: 13 },
          { col: 0, row: 14 },
        ],
        lockedTileIndex: TILE_INDEX.lake.STONE_PATH,
        openTileIndex: TILE_INDEX.lake.STONE_PATH,
      };
    case 'lake_to_garden':
      return {
        tileCoords: [
          { col: 41, row: 9 },
          { col: 41, row: 10 },
        ],
        lockedTileIndex: TILE_INDEX.lake.GATE_LOCKED,
        openTileIndex: TILE_INDEX.lake.GATE_OPEN,
      };
    case 'garden_to_lake':
      return {
        tileCoords: [
          { col: 17, row: 23 },
          { col: 18, row: 23 },
        ],
        lockedTileIndex: TILE_INDEX.garden.GATE_OPEN,
        openTileIndex: TILE_INDEX.garden.GATE_OPEN,
      };
    default:
      return {
        tileCoords: [],
        lockedTileIndex: 0,
        openTileIndex: 0,
      };
  }
}

export class AreaBuilder {
  public getMapDefinition(areaId: AreaId): AreaMapDefinition {
    switch (areaId) {
      case 'bedroom':
        return buildBedroomMapDefinition();
      case 'meadow':
        return buildMeadowMapDefinition();
      case 'lake':
        return buildLakeMapDefinition();
      case 'garden':
        return buildGardenMapDefinition();
    }
  }

  public buildArea(
    scene: Phaser.Scene,
    areaId: AreaId,
    collectedCount: number,
    endingCompleted = false
  ): { result: BuiltAreaResult; mapDef: AreaMapDefinition } {
    const mapDef = this.getMapDefinition(areaId);

    const tilemap = scene.make.tilemap({
      data: mapDef.groundData,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });

    const tileset = tilemap.addTilesetImage(
      mapDef.tilesetKey,
      mapDef.tilesetKey,
      TILE_SIZE,
      TILE_SIZE,
      0,
      0
    );

    if (!tileset) {
      throw new Error(`Failed to load tileset '${mapDef.tilesetKey}' for area '${areaId}'`);
    }

    const groundLayer = tilemap.createLayer(0, tileset, 0, 0);
    if (!groundLayer) {
      throw new Error(`Failed to create ground layer for area '${areaId}'`);
    }
    groundLayer.setDepth(0);
    groundLayer.setCollision(mapDef.solidTileIndices);

    const objects: Phaser.GameObjects.GameObject[] = [groundLayer];
    const staticGroups: Phaser.Physics.Arcade.StaticGroup[] = [];
    const gates: GateRuntime[] = [];

    // Build gates with solid physics collider (when locked) and +8px proximity sensor
    for (const gateDef of AREA_GATES[areaId]) {
      const locked = collectedCount < gateDef.requiredCount;
      const visualSpec = getGateVisualSpec(gateDef.id);

      for (const coord of visualSpec.tileCoords) {
        groundLayer.putTileAt(
          locked ? visualSpec.lockedTileIndex : visualSpec.openTileIndex,
          coord.col,
          coord.row
        );
      }

      const solidCollider = scene.add.zone(gateDef.x, gateDef.y, gateDef.width, gateDef.height);
      scene.physics.add.existing(solidCollider, true);
      const solidBody = solidCollider.body as Phaser.Physics.Arcade.StaticBody | null;
      if (solidBody) {
        solidBody.enable = locked;
      }

      const transitionZone = scene.add.zone(gateDef.x, gateDef.y, gateDef.width, gateDef.height);
      scene.physics.add.existing(transitionZone, true);

      // +8px margin on each side around the gate collider so approaching triggers friendly hint cleanly
      const sensorZone = scene.add.zone(
        gateDef.x,
        gateDef.y,
        gateDef.width + 16,
        gateDef.height + 16
      );
      scene.physics.add.existing(sensorZone, true);

      objects.push(solidCollider, transitionZone, sensorZone);

      gates.push({
        definition: gateDef,
        solidCollider,
        transitionZone,
        sensorZone,
        visualSprites: [],
        tileCoords: visualSpec.tileCoords,
        lockedTileIndex: visualSpec.lockedTileIndex,
        openTileIndex: visualSpec.openTileIndex,
        locked,
      });
    }

    let gift: GiftRuntime | null = null;
    if (areaId === 'garden') {
      // TRUE crisp 2x integer pixel-art ancient sakura tree (64x54 grid scaled 2x -> 128x108, ZERO smooth ellipses!)
      const heroKey = 'pixel_grand_cherry_tree_v2';
      if (!scene.textures.exists(heroKey)) {
        const tex = scene.textures.createCanvas(heroKey, 64, 54);
        const ctx = tex?.getContext();
        if (tex && ctx) {
          ctx.clearRect(0, 0, 64, 54);
          const p = (x: number, y: number, w: number, h: number, color: string) => {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
          };

          // Dappled pixel ground shadow beneath the wide canopy
          p(14, 48, 36, 4, 'rgba(28, 18, 38, 0.28)');
          p(20, 51, 24, 2, 'rgba(28, 18, 38, 0.18)');

          // Thick ancient gnarled bark trunk & spreading roots
          p(26, 26, 12, 22, '#38201E');
          p(23, 42, 18, 6, '#38201E');
          p(20, 45, 5, 4, '#38201E');
          p(39, 45, 5, 4, '#38201E');
          // Inner warm bark tone
          p(27, 26, 10, 21, '#6E4036');
          p(24, 43, 16, 4, '#6E4036');
          p(21, 46, 4, 2, '#6E4036');
          p(39, 46, 4, 2, '#6E4036');
          // Left sunlight bark highlights & dark grain fissures
          p(28, 27, 3, 18, '#91584A');
          p(25, 43, 3, 3, '#91584A');
          p(33, 29, 1, 8, '#4E2A25');
          p(31, 35, 1, 7, '#4E2A25');
          p(35, 38, 1, 6, '#4E2A25');
          // Scattered fallen petals at the roots
          p(22, 49, 2, 1, '#FFB8CE');
          p(40, 49, 2, 1, '#FFB8CE');
          p(31, 50, 1, 1, '#FFE6EE');

          // Helper: stepped crisp pixel-art blossom cluster (NO smooth ellipses!)
          const cluster = (cx: number, cy: number, rx: number, ry: number) => {
            // Outline layer (stepped rounded diamond-rect silhouette)
            p(cx - rx + 2, cy - ry, rx * 2 - 4, ry * 2, '#7A3058');
            p(cx - rx, cy - ry + 2, rx * 2, ry * 2 - 4, '#7A3058');
            // Deep plum-rose underside shade
            p(cx - rx + 3, cy - ry + 1, rx * 2 - 6, ry * 2 - 2, '#B8729A');
            p(cx - rx + 1, cy - ry + 3, rx * 2 - 2, ry * 2 - 6, '#B8729A');
            // Warm sakura mid-tone (shifted 1px up for volume)
            p(cx - rx + 3, cy - ry + 1, rx * 2 - 6, ry * 2 - 4, '#E89EB9');
            p(cx - rx + 2, cy - ry + 2, rx * 2 - 4, ry * 2 - 6, '#E89EB9');
            // Soft blush upper highlight
            p(cx - rx + 4, cy - ry + 2, Math.max(2, rx * 2 - 10), Math.max(2, ry - 1), '#F7C9DA');
            // Sunlit cream-pink pixel crown
            p(cx - Math.floor(rx * 0.45), cy - ry + 2, Math.max(2, Math.floor(rx * 0.8)), Math.max(1, Math.floor(ry * 0.45)), '#FFF2F6');
          };

          // Build organic overlapping pixel-art canopy silhouette
          cluster(15, 25, 11, 8);
          cluster(49, 25, 11, 8);
          cluster(32, 23, 17, 10);
          cluster(21, 15, 11, 8);
          cluster(43, 15, 11, 8);
          cluster(32, 10, 12, 7);

          // Erase harsh inner vertical borders so canopy merges into ONE lush cohesive cloud!
          p(16, 17, 32, 10, '#E89EB9');
          p(18, 13, 28, 7, '#F7C9DA');
          p(24, 7, 16, 5, '#FFF2F6');
          // Soft scalloped shade strip along bottom edge of canopy
          p(10, 29, 44, 2, '#B8729A');
          p(14, 31, 36, 1, '#9C527C');
          p(16, 28, 8, 1, '#D97CA0');
          p(28, 28, 8, 1, '#D97CA0');
          p(40, 28, 8, 1, '#D97CA0');

          // Crisp dappled blossom flecks for authentic Stardew Valley texture
          const flecks: Array<[number, number, string]> = [
            [11, 22, '#FFF2F6'], [14, 20, '#FFFFFF'], [18, 23, '#D97CA0'],
            [22, 19, '#FFF2F6'], [26, 15, '#FFFFFF'], [30, 12, '#FFFFFF'],
            [35, 11, '#FFFFFF'], [39, 15, '#FFF2F6'], [44, 18, '#D97CA0'],
            [49, 21, '#FFF2F6'], [52, 24, '#D97CA0'], [24, 25, '#F7C9DA'],
            [33, 24, '#FFFFFF'], [41, 25, '#F7C9DA'], [28, 21, '#D97CA0'],
            [37, 20, '#D97CA0'], [31, 8, '#FFFFFF'], [20, 12, '#FFFFFF'],
            [42, 12, '#FFFFFF'], [12, 26, '#F7C9DA'], [50, 26, '#F7C9DA'],
          ];
          for (const [fx, fy, col] of flecks) {
            p(fx, fy, 1, 1, col);
          }

          // Delicate weeping sakura tendrils hanging gently from outer boughs
          const vines = [
            { x: 9, y: 31, len: 7 },
            { x: 13, y: 32, len: 5 },
            { x: 50, y: 32, len: 6 },
            { x: 54, y: 31, len: 7 },
          ];
          for (const v of vines) {
            for (let dy = 0; dy < v.len; dy += 1) {
              p(v.x, v.y + dy, 1, 1, dy % 2 === 0 ? '#FFE6EE' : '#E89EB9');
            }
          }

          // Two tiny glowing pixel paper lanterns hanging from the outer branches
          const lanterns = [
            { x: 17, y: 32 },
            { x: 44, y: 32 },
          ];
          for (const ln of lanterns) {
            p(ln.x + 1, ln.y - 2, 1, 2, '#38201E');
            p(ln.x, ln.y, 3, 1, '#38201E');
            p(ln.x, ln.y + 4, 3, 1, '#38201E');
            p(ln.x, ln.y + 1, 3, 3, '#FFF2C9');
            p(ln.x + 1, ln.y + 2, 1, 1, '#FFFFFF');
          }

          tex.refresh();
        }
      }

      const cherryTree = scene.add.image(
        GARDEN_CHERRY_TREE_POS.x,
        GARDEN_CHERRY_TREE_POS.y + 26,
        heroKey
      );
      cherryTree.setOrigin(0.5, 0.88);
      cherryTree.setScale(2);
      cherryTree.setDepth(Math.round(GARDEN_CHERRY_TREE_POS.y + 18));
      objects.push(cherryTree);

      // Soft warm glow halos pulsing gently around the two hanging bough lanterns
      const boughLanternOffsets = [
        { dx: -27, dy: 0 },
        { dx: 27, dy: 0 },
      ];
      for (const off of boughLanternOffsets) {
        const lg = scene.add.circle(
          GARDEN_CHERRY_TREE_POS.x + off.dx,
          GARDEN_CHERRY_TREE_POS.y + off.dy,
          14,
          0xffd58a,
          0.26
        );
        lg.setBlendMode(Phaser.BlendModes.ADD);
        lg.setDepth(Math.round(GARDEN_CHERRY_TREE_POS.y + 22));
        objects.push(lg);
        scene.tweens.add({
          targets: lg,
          alpha: { from: 0.16, to: 0.34 },
          scale: { from: 0.92, to: 1.1 },
          duration: 1850,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      // Gentle majestic sway around the grounded roots
      scene.tweens.add({
        targets: cherryTree,
        rotation: { from: -0.006, to: 0.006 },
        duration: 3800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      const treeTrunkGroup = scene.physics.add.staticGroup();
      const trunkZone = scene.add.zone(
        GARDEN_CHERRY_TREE_POS.x,
        GARDEN_CHERRY_TREE_POS.y + 16,
        16,
        12
      );
      treeTrunkGroup.add(trunkZone, true);
      staticGroups.push(treeTrunkGroup);
      objects.push(trunkZone);

      const giftSprite = scene.physics.add.staticSprite(
        GARDEN_GIFT_POS.x,
        GARDEN_GIFT_POS.y,
        SPRITE_KEYS.gift,
        endingCompleted
          ? SPRITESHEET_FRAMES.gift.openFrame
          : SPRITESHEET_FRAMES.gift.closedFrame
      );
      giftSprite.setSize(12, 10);
      giftSprite.setOffset(2, 5);
      giftSprite.refreshBody();
      giftSprite.setDepth(Math.round(GARDEN_GIFT_POS.y + 8));

      const giftGroup = scene.physics.add.staticGroup();
      giftGroup.add(giftSprite, false);
      staticGroups.push(giftGroup);
      objects.push(giftSprite);

      gift = {
        sprite: giftSprite,
        x: GARDEN_GIFT_POS.x,
        y: GARDEN_GIFT_POS.y,
        cherryTree,
      };
    }

    return {
      result: {
        areaId,
        tilemap,
        groundLayer,
        collisionLayers: [groundLayer],
        staticGroups,
        objects,
        gates,
        gift,
      },
      mapDef,
    };
  }

  public refreshGateStates(
    gates: GateRuntime[],
    groundLayer: Phaser.Tilemaps.TilemapLayer | null,
    collectedCount: number
  ): boolean {
    let anyChanged = false;
    for (const gate of gates) {
      const shouldBeLocked = collectedCount < gate.definition.requiredCount;
      if (shouldBeLocked === gate.locked) continue;

      gate.locked = shouldBeLocked;
      const solidBody = gate.solidCollider.body as Phaser.Physics.Arcade.StaticBody | null;
      if (solidBody) {
        solidBody.enable = shouldBeLocked;
      }

      if (groundLayer) {
        for (const coord of gate.tileCoords) {
          groundLayer.putTileAt(
            shouldBeLocked ? gate.lockedTileIndex : gate.openTileIndex,
            coord.col,
            coord.row
          );
        }
      }
      anyChanged = true;
    }
    return anyChanged;
  }
}
