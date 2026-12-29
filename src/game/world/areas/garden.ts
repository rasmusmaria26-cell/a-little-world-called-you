import { AREAS } from '../../../shared/areas.ts';
import { TILE_INDEX, TILESET_KEYS } from '../../assets/assetConfig.ts';
import type { AreaMapDefinition } from '../types.ts';

export const GARDEN_CHERRY_TREE_POS = { x: 288, y: 112 };
export const GARDEN_GIFT_POS = { x: 288, y: 152 };

export function buildGardenMapDefinition(): AreaMapDefinition {
  const { mapCols: cols, mapRows: rows } = AREAS.garden;
  const T = TILE_INDEX.garden;

  const groundData: number[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      const isTop = r === 0;
      const isBottom = r === rows - 1;
      const isLeft = c === 0;
      const isRight = c === cols - 1;

      if (isBottom && (c === 17 || c === 18)) {
        row.push(T.GATE_OPEN);
      } else if (isTop || isBottom || isLeft || isRight) {
        row.push((r + c) % 3 === 0 ? T.HEDGE : T.BUSH);
      } else {
        row.push((r * 5 + c * 7) % 5 === 0 ? T.GRASS_B : T.GRASS_A);
      }
    }
    groundData.push(row);
  }

  // Central petal path from south entrance (17..18, 23) up to the gift beneath the cherry tree
  for (let r = 9; r <= 23; r += 1) {
    groundData[r][17] = T.PETAL_PATH;
    groundData[r][18] = T.PETAL_PATH;
  }

  // Circular petal courtyard around the cherry blossom tree & gift
  for (let r = 8; r <= 12; r += 1) {
    for (let c = 14; c <= 21; c += 1) {
      groundData[r][c] = T.PETAL_PATH;
    }
  }

  // Side paths reaching letters: (8,17), (27,17), (7,9), (28,9), (13,13), (23,13)
  for (let c = 8; c <= 27; c += 1) {
    groundData[17][c] = T.STEPPING_STONES;
  }
  for (let c = 13; c <= 23; c += 1) {
    groundData[13][c] = T.STEPPING_STONES;
  }
  for (let r = 9; r <= 17; r += 1) {
    groundData[r][7] = T.STEPPING_STONES;
    groundData[r][28] = T.STEPPING_STONES;
  }

  // Decorative hedges & low stone borders near corners
  for (let c = 3; c <= 10; c += 1) {
    groundData[3][c] = T.FENCE_HORIZ;
    groundData[20][c] = T.FENCE_HORIZ;
  }
  for (let c = 25; c <= 32; c += 1) {
    groundData[3][c] = T.FENCE_HORIZ;
    groundData[20][c] = T.FENCE_HORIZ;
  }

  // Wooden benches framing the central courtyard (west bench replaced by cute layered sprite!)
  groundData[15][11] = T.GRASS_A;
  groundData[15][12] = T.GRASS_A;
  groundData[15][23] = T.BENCH_LEFT;
  groundData[15][24] = T.BENCH_RIGHT;

  // Decorative lanterns & planters
  const lanternCoords: Array<[number, number]> = [
    [13, 8],
    [22, 8],
    [15, 19],
    [20, 19],
    [6, 12],
    [29, 12],
  ];
  for (const [lc, lr] of lanternCoords) {
    groundData[lr][lc] = T.LANTERN_LIT;
  }

  // Perimeter accent trees (small blossom trees in corners, well clear of paths/letters)
  const cornerTrees: Array<[number, number]> = [
    [3, 5],
    [32, 5],
    [3, 17],
    [32, 17],
  ];
  for (const [tc, tr] of cornerTrees) {
    groundData[tr][tc] = T.TREE_CANOPY;
    groundData[tr + 1][tc] = T.TREE_TRUNK;
  }

  // Planters & rocks
  groundData[10][11] = T.PLANTER;
  groundData[10][24] = T.PLANTER;
  groundData[19][13] = T.ROCK;
  groundData[19][22] = T.ROCK;
  groundData[21][16] = T.SIGNPOST;

  // Walkable pink & lavender flowers + fallen petal clusters
  const flowerSpots: Array<[number, number, number]> = [
    [9, 17, T.FLOWERS_PINK],
    [8, 18, T.FLOWERS_LAVENDER],
    [26, 17, T.FLOWERS_PINK],
    [27, 18, T.FLOWERS_LAVENDER],
    [6, 9, T.FLOWERS_PINK],
    [8, 8, T.FLOWERS_LAVENDER],
    [29, 9, T.FLOWERS_PINK],
    [27, 8, T.FLOWERS_LAVENDER],
    [12, 12, T.PETAL_CLUSTER],
    [23, 12, T.PETAL_CLUSTER],
    [15, 10, T.PETAL_CLUSTER],
    [20, 10, T.PETAL_CLUSTER],
    [16, 14, T.FLOWERS_PINK],
    [19, 14, T.FLOWERS_LAVENDER],
    [10, 6, T.FLOWERS_PINK],
    [25, 6, T.FLOWERS_LAVENDER],
    [14, 16, T.PETAL_CLUSTER],
    [21, 16, T.PETAL_CLUSTER],
    [10, 19, T.FLOWERS_LAVENDER],
    [25, 19, T.FLOWERS_PINK],
    [15, 21, T.PETAL_CLUSTER],
    [20, 21, T.PETAL_CLUSTER],
    [5, 14, T.FLOWERS_PINK],
    [30, 14, T.FLOWERS_LAVENDER],
    [12, 8, T.PETAL_CLUSTER],
    [23, 8, T.PETAL_CLUSTER],
  ];
  for (const [fc, fr, tile] of flowerSpots) {
    groundData[fr][fc] = tile;
  }

  return {
    cols,
    rows,
    tilesetKey: TILESET_KEYS.garden,
    groundData,
    solidTileIndices: [
      T.TREE_CANOPY,
      T.TREE_TRUNK,
      T.BUSH,
      T.BENCH_LEFT,
      T.BENCH_RIGHT,
      T.LANTERN_LIT,
      T.ROCK,
      T.FENCE_HORIZ,
      T.FENCE_POST,
      T.SIGNPOST,
      T.PLANTER,
      T.STONE_BORDER,
      T.HEDGE,
      T.LANTERN_POST_TOP,
      T.LANTERN_POST_BASE,
    ],
    lanternLights: [
      ...lanternCoords.map(([lc, lr]) => ({
        x: lc * 16 + 8,
        y: lr * 16 + 8,
        color: 0xf5d8db,
        radius: 40,
      })),
      {
        x: GARDEN_CHERRY_TREE_POS.x,
        y: GARDEN_CHERRY_TREE_POS.y + 24,
        color: 0xe8afc0,
        radius: 68,
      },
    ],
  };
}
