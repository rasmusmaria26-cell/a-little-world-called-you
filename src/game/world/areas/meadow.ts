import { AREAS } from '../../../shared/areas.ts';
import { TILE_INDEX, TILESET_KEYS } from '../../assets/assetConfig.ts';
import type { AreaMapDefinition } from '../types.ts';

export function buildMeadowMapDefinition(): AreaMapDefinition {
  const { mapCols: cols, mapRows: rows } = AREAS.meadow;
  const T = TILE_INDEX.meadow;

  const groundData: number[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      const isTop = r === 0;
      const isBottom = r === rows - 1;
      const isLeft = c === 0;
      const isRight = c === cols - 1;

      if (isLeft && (r === 12 || r === 13)) {
        row.push(T.COTTAGE_DOOR);
      } else if (isRight && (r === 12 || r === 13)) {
        row.push(T.GATE_LOCKED);
      } else if (isTop || isBottom || isLeft || isRight) {
        row.push((r + c) % 3 === 0 ? T.BUSH : T.TREE_CANOPY);
      } else {
        row.push((r * 7 + c * 3) % 5 === 0 ? T.GRASS_B : T.GRASS_A);
      }
    }
    groundData.push(row);
  }

  // Main winding dirt path from West Cottage Door (1,12..13) to East Wooden Gate (38,12..13)
  for (let c = 1; c < cols - 1; c += 1) {
    groundData[12][c] = T.PATH_DIRT;
    groundData[13][c] = T.PATH_DIRT;
  }

  // Branch paths toward north & south meadow clearings
  for (let r = 7; r <= 12; r += 1) {
    groundData[r][8] = T.STEPPING_STONES;
    groundData[r][32] = T.STEPPING_STONES;
  }
  for (let r = 5; r <= 12; r += 1) {
    groundData[r][15] = T.STEPPING_STONES;
  }
  for (let r = 13; r <= 19; r += 1) {
    groundData[r][11] = T.STEPPING_STONES;
    groundData[r][27] = T.STEPPING_STONES;
  }

  // Cozy cottage facade on the west edge above the cottage door
  for (let c = 1; c <= 3; c += 1) {
    groundData[9][c] = T.COTTAGE_ROOF;
    groundData[10][c] = T.COTTAGE_WALL;
  }
  groundData[11][1] = T.COTTAGE_DOOR;
  groundData[11][2] = T.FLOWERS_PINK;
  groundData[11][3] = T.SIGNPOST;

  // Decorative wooden fences (with plenty of open paths around them)
  for (let c = 5; c <= 12; c += 1) {
    if (c !== 8) groundData[3][c] = T.FENCE_HORIZ;
  }
  groundData[3][4] = T.FENCE_POST;
  groundData[3][13] = T.FENCE_POST;

  for (let c = 24; c <= 34; c += 1) {
    if (c !== 32) groundData[22][c] = T.FENCE_HORIZ;
  }
  groundData[22][23] = T.FENCE_POST;
  groundData[22][35] = T.FENCE_POST;

  // Trees (2-tile tall canopy + trunk) placed cleanly away from paths and letters:
  // Letters: (8,7), (15,5), (21,11), (11,19), (27,18), (32,7), (35,15)
  const treeCoords: Array<[number, number]> = [
    [5, 5],
    [11, 5],
    [20, 4],
    [26, 5],
    [35, 4],
    [5, 17],
    [16, 17],
    [22, 19],
    [33, 19],
    [36, 9],
  ];
  for (const [tc, tr] of treeCoords) {
    groundData[tr][tc] = T.TREE_CANOPY;
    groundData[tr + 1][tc] = T.TREE_TRUNK;
  }

  // Wooden benches near clearings (above #10 at (11,19) and above #11 at (27,18))
  groundData[17][10] = T.BENCH_LEFT;
  groundData[17][11] = T.BENCH_RIGHT;
  groundData[16][26] = T.BENCH_LEFT;
  groundData[16][27] = T.BENCH_RIGHT;

  // Decorative rocks & logs
  groundData[8][24] = T.ROCK;
  groundData[15][6] = T.ROCK;
  groundData[20][19] = T.LOG;
  groundData[6][29] = T.ROCK;
  groundData[16][34] = T.SIGNPOST;

  // Wildflowers & sprouts (walkable!)
  const flowerSpots: Array<[number, number, number]> = [
    [7, 7, T.FLOWERS_PINK],
    [9, 7, T.FLOWERS_WHITE],
    [8, 8, T.FLOWERS_WHITE],
    [14, 5, T.FLOWERS_PINK],
    [16, 5, T.FLOWERS_WHITE],
    [15, 6, T.SPROUTS],
    [20, 10, T.FLOWERS_PINK],
    [22, 10, T.FLOWERS_WHITE],
    [10, 20, T.FLOWERS_PINK],
    [12, 19, T.FLOWERS_WHITE],
    [26, 19, T.FLOWERS_PINK],
    [28, 18, T.FLOWERS_WHITE],
    [31, 7, T.FLOWERS_PINK],
    [33, 8, T.FLOWERS_WHITE],
    [34, 15, T.FLOWERS_PINK],
    [36, 15, T.FLOWERS_WHITE],
    [18, 8, T.SPROUTS],
    [25, 10, T.FLOWERS_PINK],
    [7, 15, T.FLOWERS_WHITE],
    [30, 15, T.SPROUTS],
    [13, 8, T.FLOWERS_WHITE],
    [19, 15, T.FLOWERS_PINK],
    [23, 7, T.FLOWERS_PINK],
    [29, 10, T.FLOWERS_WHITE],
    [9, 16, T.SPROUTS],
    [14, 19, T.FLOWERS_PINK],
    [24, 15, T.FLOWERS_WHITE],
    [29, 20, T.FLOWERS_PINK],
    [34, 10, T.FLOWERS_WHITE],
    [3, 15, T.FLOWERS_PINK],
    [37, 16, T.SPROUTS],
    [17, 6, T.FLOWERS_WHITE],
  ];
  for (const [fc, fr, tile] of flowerSpots) {
    groundData[fr][fc] = tile;
  }

  return {
    cols,
    rows,
    tilesetKey: TILESET_KEYS.meadow,
    groundData,
    solidTileIndices: [
      T.TREE_CANOPY,
      T.TREE_TRUNK,
      T.BUSH,
      T.FENCE_HORIZ,
      T.FENCE_VERT,
      T.FENCE_POST,
      T.ROCK,
      T.BENCH_LEFT,
      T.BENCH_RIGHT,
      T.COTTAGE_WALL,
      T.COTTAGE_ROOF,
      T.SIGNPOST,
      T.LOG,
    ],
  };
}
