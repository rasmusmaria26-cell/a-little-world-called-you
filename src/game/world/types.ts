import type Phaser from 'phaser';
import type { AreaGateDefinition, AreaId } from '../../shared/types.ts';

export interface GateRuntime {
  definition: AreaGateDefinition;
  solidCollider: Phaser.GameObjects.Zone;
  transitionZone: Phaser.GameObjects.Zone;
  sensorZone: Phaser.GameObjects.Zone;
  visualSprites: Phaser.GameObjects.GameObject[];
  tileCoords: Array<{ col: number; row: number }>;
  lockedTileIndex: number;
  openTileIndex: number;
  locked: boolean;
}

export interface GiftRuntime {
  sprite: Phaser.Physics.Arcade.Sprite;
  x: number;
  y: number;
  cherryTree: Phaser.GameObjects.Image;
}

export interface BuiltAreaResult {
  areaId: AreaId;
  tilemap: Phaser.Tilemaps.Tilemap;
  groundLayer: Phaser.Tilemaps.TilemapLayer;
  collisionLayers: Phaser.Tilemaps.TilemapLayer[];
  staticGroups: Phaser.Physics.Arcade.StaticGroup[];
  objects: Phaser.GameObjects.GameObject[];
  gates: GateRuntime[];
  gift: GiftRuntime | null;
}

export interface AreaMapDefinition {
  cols: number;
  rows: number;
  tilesetKey: string;
  groundData: number[][];
  solidTileIndices: number[];
  overlayProps?: Array<{
    col: number;
    row: number;
    tileIndex: number;
    solid?: boolean;
  }>;
  lanternLights?: Array<{
    x: number;
    y: number;
    color: number;
    radius: number;
  }>;
}
