import { AREAS } from '../../../shared/areas.ts';
import { TILE_INDEX, TILESET_KEYS } from '../../assets/assetConfig.ts';
import type { AreaMapDefinition } from '../types.ts';

export function buildLakeMapDefinition(): AreaMapDefinition {
  const { mapCols: cols, mapRows: rows } = AREAS.lake;
  const T = TILE_INDEX.lake;

  const groundData: number[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      const isTop = r === 0;
      const isBottom = r === rows - 1;
      const isLeft = c === 0;
      const isRight = c === cols - 1;

      if (isLeft && (r === 13 || r === 14)) {
        row.push(T.STONE_PATH);
      } else if (isRight && (r === 9 || r === 10)) {
        row.push(T.GATE_LOCKED);
      } else if (isTop || isBottom || isLeft || isRight) {
        row.push((r + c) % 3 === 0 ? T.BUSH : T.TREE_CANOPY);
      } else {
        row.push((r * 5 + c * 3) % 6 === 0 ? T.GRASS_B : T.GRASS_A);
      }
    }
    groundData.push(row);
  }

  // Central Moonlight Lake water body (cols 16..26, rows 2..25)
  for (let r = 2; r <= 25; r += 1) {
    for (let c = 16; c <= 26; c += 1) {
      // Taper ends slightly for an organic shoreline
      if ((r === 2 || r === 25) && (c <= 17 || c >= 25)) continue;
      groundData[r][c] = (r + c) % 2 === 0 ? T.WATER_A : T.WATER_B;
    }
  }

  // Decorative rocks in the water away from the bridge
  groundData[6][19] = T.WATER_ROCK;
  groundData[8][23] = T.WATER_ROCK;
  groundData[20][18] = T.WATER_ROCK;
  groundData[22][24] = T.WATER_ROCK;

  // Walkable 3-tile-high wooden bridge spanning across the water (rows 13..15, cols 15..27)
  // Letter #16 sits right on the bridge at (21, 14)!
  for (let c = 15; c <= 27; c += 1) {
    groundData[12][c] = T.BRIDGE_TOP_RAIL;
    groundData[13][c] = T.BRIDGE_DECK;
    groundData[14][c] = T.BRIDGE_DECK;
    groundData[15][c] = T.BRIDGE_DECK;
    groundData[16][c] = T.BRIDGE_BOT_RAIL;
  }

  // West shore stone paths connecting west entrance (1..14, 13..14) and letters (6,8), (14,6), (11,22)
  for (let c = 1; c <= 14; c += 1) {
    groundData[13][c] = T.STONE_PATH;
    groundData[14][c] = T.STONE_PATH;
  }
  for (let r = 8; r <= 13; r += 1) {
    groundData[r][6] = T.SHORE_PATH;
  }
  for (let c = 6; c <= 14; c += 1) {
    groundData[6][c] = T.SHORE_PATH;
  }
  groundData[7][14] = T.SHORE_PATH;
  groundData[8][14] = T.SHORE_PATH;
  groundData[9][14] = T.SHORE_PATH;
  groundData[9][15] = T.BRIDGE_DECK;
  groundData[10][14] = T.SHORE_PATH;
  for (let r = 14; r <= 22; r += 1) {
    groundData[r][11] = T.SHORE_PATH;
  }

  // East shore stone paths connecting bridge (28..40, 13..14) to east gate (40, 9..10)
  // and letters (29,22), (34,19), (36,7)
  for (let c = 28; c <= 35; c += 1) {
    groundData[13][c] = T.STONE_PATH;
    groundData[14][c] = T.STONE_PATH;
  }
  for (let r = 9; r <= 14; r += 1) {
    groundData[r][35] = T.STONE_PATH;
    groundData[r][36] = T.STONE_PATH;
  }
  for (let c = 36; c <= 40; c += 1) {
    groundData[9][c] = T.STONE_PATH;
    groundData[10][c] = T.STONE_PATH;
  }
  groundData[7][36] = T.SHORE_PATH;
  groundData[8][36] = T.SHORE_PATH;
  for (let r = 15; r <= 22; r += 1) {
    groundData[r][29] = T.SHORE_PATH;
  }
  for (let c = 29; c <= 34; c += 1) {
    groundData[19][c] = T.SHORE_PATH;
  }

  // Trees on west & east shores (cleanly away from paths and letters)
  const treeCoords: Array<[number, number]> = [
    [3, 3],
    [10, 3],
    [3, 19],
    [7, 23],
    [31, 3],
    [38, 3],
    [30, 16],
    [38, 22],
  ];
  for (const [tc, tr] of treeCoords) {
    groundData[tr][tc] = T.TREE_CANOPY;
    groundData[tr + 1][tc] = T.TREE_TRUNK;
  }

  // Lit lanterns along the shore & bridge approaches
  const lanternCoords: Array<[number, number]> = [
    [14, 11],
    [14, 17],
    [28, 11],
    [28, 17],
    [5, 11],
    [37, 11],
    [10, 20],
    [31, 21],
  ];
  for (const [lc, lr] of lanternCoords) {
    groundData[lr][lc] = T.LANTERN_LIT;
  }

  // Benches, rocks & night flowers
  groundData[10][9] = T.BENCH;
  groundData[17][32] = T.BENCH;
  groundData[4][6] = T.ROCK;
  groundData[24][13] = T.ROCK;
  groundData[24][33] = T.ROCK;

  const nightFlowers: Array<[number, number]> = [
    [5, 8],
    [7, 9],
    [13, 6],
    [10, 22],
    [28, 22],
    [33, 19],
    [35, 7],
    [37, 6],
    [4, 16],
    [8, 17],
    [13, 19],
    [29, 8],
    [32, 10],
    [37, 15],
    [35, 22],
    [29, 24],
  ];
  for (const [fc, fr] of nightFlowers) {
    groundData[fr][fc] = T.NIGHT_FLOWER;
  }

  return {
    cols,
    rows,
    tilesetKey: TILESET_KEYS.lake,
    groundData,
    solidTileIndices: [
      T.WATER_A,
      T.WATER_B,
      T.WATER_ROCK,
      T.BRIDGE_TOP_RAIL,
      T.BRIDGE_BOT_RAIL,
      T.BRIDGE_VERT_RAIL,
      T.TREE_CANOPY,
      T.TREE_TRUNK,
      T.LANTERN_UNLIT,
      T.LANTERN_LIT,
      T.ROCK,
      T.BUSH,
      T.BENCH,
      T.FENCE_POST,
    ],
    lanternLights: lanternCoords.map(([lc, lr]) => ({
      x: lc * 16 + 8,
      y: lr * 16 + 8,
      color: 0xd8b7d8,
      radius: 42,
    })),
  };
}
