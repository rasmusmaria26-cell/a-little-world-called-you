import { AREAS } from '../../../shared/areas.ts';
import { TILE_INDEX, TILESET_KEYS } from '../../assets/assetConfig.ts';
import type { AreaMapDefinition } from '../types.ts';

export function buildBedroomMapDefinition(): AreaMapDefinition {
  const { mapCols: cols, mapRows: rows } = AREAS.bedroom;
  const T = TILE_INDEX.bedroom;

  const groundData: number[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      const isTop = r === 0;
      const isBottom = r === rows - 1;
      const isLeft = c === 0;
      const isRight = c === cols - 1;

      if (isTop) {
        if (c === 5 || c === 6 || c === 17 || c === 18) {
          row.push(T.WINDOW);
        } else if (c === 11 || c === 12) {
          row.push(T.PICTURE);
        } else {
          row.push(T.WALL_TRIM);
        }
      } else if (isBottom) {
        // South door at cols 11..12 (x: 176..208, center 192)
        if (c === 11 || c === 12) {
          row.push(T.DOOR_LOCKED);
        } else {
          row.push(T.WALL_SOLID);
        }
      } else if (isLeft || isRight) {
        row.push(T.WALL_SOLID);
      } else if (r >= 6 && r <= 8 && c >= 10 && c <= 13) {
        if (c === 10) row.push(T.RUG_LEFT);
        else if (c === 13) row.push(T.RUG_RIGHT);
        else row.push(T.RUG_CENTER);
      } else if (r === 14 && (c === 11 || c === 12)) {
        row.push(T.FLOOR_MAT);
      } else {
        row.push((r + c) % 2 === 0 ? T.FLOOR_A : T.FLOOR_B);
      }
    }
    groundData.push(row);
  }

  // Cozy Bedroom furniture (avoiding spawn (12,8), entry (12,13), and letters:
  // (6,5), (16,5), (5,11), (12,10), (19,9), (18,13))
  // Bed on top-left
  groundData[2][2] = T.BED_TOP;
  groundData[2][3] = T.BED_TOP;
  groundData[3][2] = T.BED_BOTTOM;
  groundData[3][3] = T.BED_BOTTOM;
  groundData[2][4] = T.NIGHTSTAND;
  groundData[1][4] = T.LAMP;

  // Bookshelf along north wall
  groundData[1][8] = T.BOOKSHELF_TOP;
  groundData[1][9] = T.BOOKSHELF_TOP;
  groundData[2][8] = T.BOOKSHELF_BOTTOM;
  groundData[2][9] = T.BOOKSHELF_BOTTOM;

  // Study desk & chair on top-right
  groundData[2][17] = T.DESK_LEFT;
  groundData[2][18] = T.DESK_RIGHT;
  groundData[3][17] = T.CHAIR;
  groundData[2][20] = T.SMALL_TABLE;
  groundData[3][20] = T.STOOL;

  // Potted plants & cozy corners
  groundData[1][2] = T.PLANT;
  groundData[1][21] = T.PLANT;
  groundData[13][2] = T.PLANT;
  groundData[13][21] = T.PLANT;
  groundData[8][2] = T.SMALL_TABLE;
  groundData[12][8] = T.STOOL;

  return {
    cols,
    rows,
    tilesetKey: TILESET_KEYS.bedroom,
    groundData,
    // DOOR_LOCKED and DOOR_OPEN are excluded from tile collision;
    // GateRuntime manages the solid door collider dynamically.
    solidTileIndices: [
      T.WALL_SOLID,
      T.WALL_TRIM,
      T.WINDOW,
      T.PICTURE,
      T.BED_TOP,
      T.BED_BOTTOM,
      T.NIGHTSTAND,
      T.LAMP,
      T.BOOKSHELF_TOP,
      T.BOOKSHELF_BOTTOM,
      T.DESK_LEFT,
      T.DESK_RIGHT,
      T.SMALL_TABLE,
      T.PLANT,
      T.STOOL,
    ],
    lanternLights: [
      { x: 4 * 16 + 8, y: 1 * 16 + 8, color: 0xe8cfa7, radius: 36 },
      { x: 5 * 16 + 16, y: 1 * 16 + 8, color: 0xe8cfa7, radius: 32 },
      { x: 17 * 16 + 16, y: 1 * 16 + 8, color: 0xe8cfa7, radius: 32 },
    ],
  };
}
