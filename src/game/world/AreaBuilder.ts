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
        lockedTileIndex: TILE_INDEX.meadow.COTTAGE_DOOR,
        openTileIndex: TILE_INDEX.meadow.COTTAGE_DOOR,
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
      const cherryTree = scene.add.image(
        GARDEN_CHERRY_TREE_POS.x,
        GARDEN_CHERRY_TREE_POS.y,
        SPRITE_KEYS.cherryTree
      );
      cherryTree.setDepth(Math.round(GARDEN_CHERRY_TREE_POS.y + 18));
      objects.push(cherryTree);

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
