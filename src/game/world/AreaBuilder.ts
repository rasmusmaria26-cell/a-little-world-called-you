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
      const heroKey = 'pixel_grand_cherry_tree';
      if (!scene.textures.exists(heroKey)) {
        const tex = scene.textures.createCanvas(heroKey, 128, 108);
        const ctx = tex?.getContext();
        if (tex && ctx) {
          ctx.clearRect(0, 0, 128, 108);

          // Soft wide dappled ground shadow beneath the grand canopy
          ctx.fillStyle = 'rgba(28, 18, 38, 0.34)';
          ctx.beginPath();
          ctx.ellipse(64, 96, 46, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Thick ancient gnarled bark trunk & sweeping root flare
          ctx.fillStyle = '#38201E';
          ctx.fillRect(52, 52, 24, 42);
          ctx.fillRect(46, 82, 36, 12);
          ctx.fillRect(40, 88, 12, 8);
          ctx.fillRect(76, 88, 12, 8);
          // Sweeping main boughs reaching outward into the huge canopy
          ctx.fillRect(36, 42, 20, 12);
          ctx.fillRect(72, 42, 20, 12);

          // Warm brown bark shading & wood grain texture
          ctx.fillStyle = '#6E4036';
          ctx.fillRect(54, 52, 20, 41);
          ctx.fillRect(48, 84, 32, 9);
          ctx.fillRect(42, 89, 9, 5);
          ctx.fillRect(77, 89, 9, 5);
          // Highlighted left bark ridges
          ctx.fillStyle = '#91584A';
          ctx.fillRect(56, 54, 6, 36);
          ctx.fillRect(50, 85, 6, 6);
          // Dark bark fissure accents
          ctx.fillStyle = '#4E2A25';
          ctx.fillRect(66, 56, 2, 16);
          ctx.fillRect(62, 68, 2, 14);
          ctx.fillRect(70, 74, 2, 12);

          // Cute tiny pink petals resting along the root base
          ctx.fillStyle = '#FFB8CE';
          ctx.fillRect(46, 94, 3, 2);
          ctx.fillRect(74, 93, 3, 2);
          ctx.fillRect(58, 95, 2, 2);
          ctx.fillStyle = '#FFE6EE';
          ctx.fillRect(47, 94, 1, 1);
          ctx.fillRect(75, 93, 1, 1);

          // Helper for lush rounded pixel-art blossom puffs
          const drawPuff = (
            cx: number,
            cy: number,
            rx: number,
            ry: number,
            outline: string,
            shade: string,
            mid: string,
            highlight: string,
            cream: string
          ) => {
            ctx.fillStyle = outline;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 1, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = mid;
            ctx.beginPath();
            ctx.ellipse(cx, cy - 1, rx - 1, ry - 2, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = highlight;
            ctx.beginPath();
            ctx.ellipse(cx - rx * 0.14, cy - ry * 0.25, rx * 0.72, ry * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = cream;
            ctx.beginPath();
            ctx.ellipse(cx - rx * 0.18, cy - ry * 0.42, rx * 0.42, ry * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
          };

          const O = '#7A3058';
          const S = '#B8729A';
          const M = '#E89EB9';
          const H = '#F7C9DA';
          const C = '#FFF2F6';

          // Tier 1: Wide billowing lower side clouds
          drawPuff(28, 52, 22, 16, O, S, M, H, C);
          drawPuff(100, 52, 22, 16, O, S, M, H, C);
          // Tier 2: Full lush central blossom mass
          drawPuff(64, 46, 34, 22, O, S, M, H, C);
          // Tier 3: Upper left & right sculpted crowns
          drawPuff(42, 28, 22, 16, O, S, M, H, C);
          drawPuff(86, 28, 22, 16, O, S, M, H, C);
          // Tier 4: Majestic sunlit apex crown
          drawPuff(64, 18, 24, 15, O, S, M, H, C);

          // Delicate weeping cherry blossom tendrils hanging gently from outer boughs
          const vines = [
            { x: 18, y: 64, len: 12 },
            { x: 26, y: 66, len: 10 },
            { x: 40, y: 62, len: 8 },
            { x: 88, y: 62, len: 8 },
            { x: 102, y: 66, len: 11 },
            { x: 110, y: 64, len: 13 },
          ];
          for (const v of vines) {
            for (let dy = 0; dy < v.len; dy += 2) {
              ctx.fillStyle = dy % 4 === 0 ? '#FFE6EE' : '#F2A4BE';
              ctx.fillRect(v.x, v.y + dy, 2, 2);
            }
          }

          // Scattered individual sakura flower dot highlights across the canopy
          const dots: Array<[number, number, string]> = [
            [24, 48, '#FFF5F8'],
            [34, 42, '#D97CA0'],
            [48, 32, '#FFF5F8'],
            [58, 22, '#FFFFFF'],
            [68, 16, '#FFFFFF'],
            [78, 26, '#FFF5F8'],
            [92, 34, '#D97CA0'],
            [104, 48, '#FFF5F8'],
            [56, 44, '#D97CA0'],
            [72, 46, '#FFF5F8'],
            [64, 34, '#FFF5F8'],
            [44, 52, '#FFF5F8'],
            [84, 52, '#FFF5F8'],
          ];
          for (const [dx, dy, col] of dots) {
            ctx.fillStyle = col;
            ctx.fillRect(dx, dy, 2, 2);
          }

          // Two tiny glowing warm paper lanterns hanging gracefully from the lower boughs!
          const lanterns = [
            { x: 34, y: 62 },
            { x: 94, y: 62 },
          ];
          for (const ln of lanterns) {
            ctx.fillStyle = '#38201E';
            ctx.fillRect(ln.x + 2, ln.y - 3, 1, 3);
            ctx.fillRect(ln.x, ln.y, 5, 1);
            ctx.fillRect(ln.x, ln.y + 6, 5, 1);
            ctx.fillStyle = '#FFB6C9';
            ctx.fillRect(ln.x - 1, ln.y + 1, 7, 5);
            ctx.fillStyle = '#FFF2C9';
            ctx.fillRect(ln.x + 1, ln.y + 1, 3, 5);
          }

          tex.refresh();
        }
      }

      const cherryTree = scene.add.image(
        GARDEN_CHERRY_TREE_POS.x,
        GARDEN_CHERRY_TREE_POS.y + 28,
        heroKey
      );
      cherryTree.setOrigin(0.5, 0.88);
      cherryTree.setDepth(Math.round(GARDEN_CHERRY_TREE_POS.y + 18));
      objects.push(cherryTree);

      // Soft warm glow halos pulsing gently around the two hanging bough lanterns
      const boughLanternOffsets = [
        { dx: -27, dy: -2 },
        { dx: 33, dy: -2 },
      ];
      for (const off of boughLanternOffsets) {
        const lg = scene.add.circle(
          GARDEN_CHERRY_TREE_POS.x + off.dx,
          GARDEN_CHERRY_TREE_POS.y + off.dy,
          15,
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
        rotation: { from: -0.008, to: 0.008 },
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
