import { AREAS } from '../../../shared/areas.ts';
import { TILE_INDEX, TILESET_KEYS } from '../../assets/assetConfig.ts';
import type { AreaMapDefinition } from '../types.ts';

/**
 * Snug, warm 16x11 cottage bedroom interior!
 * Every single one of the 6 Bedroom letters (#1–#6) is hidden inside real furniture
 * (Bed Pillow, Nightstand Drawer, Bookshelf, Study Desk Drawer, Wardrobe/Cupboard, Side Chest).
 */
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
        if (c === 4 || c === 5 || c === 10 || c === 11) {
          row.push(T.WINDOW);
        } else if (c === 7 || c === 8) {
          row.push(T.PICTURE);
        } else {
          row.push(T.WALL_TRIM);
        }
      } else if (isBottom) {
        // South door centered at cols 7..8 (x: 112..144, center 128)
        if (c === 7 || c === 8) {
          row.push(T.DOOR_LOCKED);
        } else {
          row.push(T.WALL_SOLID);
        }
      } else if (isLeft || isRight) {
        row.push(T.WALL_SOLID);
      } else if (r >= 4 && r <= 7 && c >= 6 && c <= 9) {
        if (c === 6) row.push(T.RUG_LEFT);
        else if (c === 9) row.push(T.RUG_RIGHT);
        else row.push(T.RUG_CENTER);
      } else if (r === 9 && (c === 7 || c === 8)) {
        row.push(T.FLOOR_MAT);
      } else {
        row.push((r + c) % 2 === 0 ? T.FLOOR_A : T.FLOOR_B);
      }
    }
    groundData.push(row);
  }

  // Bed on top-left (Letter #1 hidden under pillow)
  groundData[1][1] = T.BED_TOP;
  groundData[1][2] = T.BED_TOP;
  groundData[2][1] = T.BED_BOTTOM;
  groundData[2][2] = T.BED_BOTTOM;

  // Nightstand drawer right next to bed (Letter #2 hidden inside drawer)
  groundData[1][3] = T.LAMP;
  groundData[2][3] = T.NIGHTSTAND;

  // Cozy Bookshelf along north wall (Letter #3 hidden between books)
  groundData[1][6] = T.BOOKSHELF_TOP;
  groundData[1][7] = T.BOOKSHELF_TOP;
  groundData[2][6] = T.BOOKSHELF_BOTTOM;
  groundData[2][7] = T.BOOKSHELF_BOTTOM;

  // Study Desk & Chair (Letter #4 hidden in desk drawer)
  groundData[2][10] = T.DESK_LEFT;
  groundData[2][11] = T.DESK_RIGHT;
  groundData[3][10] = T.CHAIR;

  // Wooden Wardrobe / Cupboard on right wall (Letter #5 hidden inside cupboard)
  groundData[1][13] = T.BOOKSHELF_TOP;
  groundData[1][14] = T.BOOKSHELF_TOP;
  groundData[2][13] = T.BOOKSHELF_BOTTOM;
  groundData[2][14] = T.BOOKSHELF_BOTTOM;

  // Cozy Side Chest / Table on lower-left wall (Letter #6 hidden inside chest)
  groundData[6][1] = T.SMALL_TABLE;
  groundData[7][1] = T.STOOL;

  // Corner potted plants
  groundData[9][2] = T.PLANT;
  groundData[9][13] = T.PLANT;
  groundData[6][14] = T.PLANT;

  return {
    cols,
    rows,
    tilesetKey: TILESET_KEYS.bedroom,
    groundData,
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
      { x: 3 * 16 + 8, y: 1 * 16 + 8, color: 0xe8cfa7, radius: 34 },
      { x: 4.5 * 16 + 8, y: 0 * 16 + 8, color: 0xe8cfa7, radius: 30 },
      { x: 10.5 * 16 + 8, y: 0 * 16 + 8, color: 0xe8cfa7, radius: 30 },
    ],
  };
}
