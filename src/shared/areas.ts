import type { AreaDefinition, AreaGateDefinition, AreaId } from './types.ts';

export const TILE_SIZE = 16;
export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 180;
export const TOTAL_LETTERS = 26;

export const AREA_ORDER: readonly AreaId[] = ['bedroom', 'meadow', 'lake', 'garden'];

export const AREAS: Record<AreaId, AreaDefinition> = {
  bedroom: {
    id: 'bedroom',
    name: 'The Little Bedroom',
    unlockThreshold: 0,
    letterCount: 6,
    paletteKey: 'warm',
    musicKey: 'bgm_bedroom',
    mapCols: 24,
    mapRows: 16,
    widthPx: 384,
    heightPx: 256,
    defaultSpawn: {
      x: 192,
      y: 128,
      facing: 'down',
    },
    entrySpawns: {
      meadow: {
        x: 192,
        y: 212,
        facing: 'up',
      },
    },
  },
  meadow: {
    id: 'meadow',
    name: 'The Flower Meadow',
    unlockThreshold: 6,
    letterCount: 7,
    paletteKey: 'meadow',
    musicKey: 'bgm_meadow',
    mapCols: 40,
    mapRows: 26,
    widthPx: 640,
    heightPx: 416,
    defaultSpawn: {
      x: 56,
      y: 208,
      facing: 'right',
    },
    entrySpawns: {
      bedroom: {
        x: 56,
        y: 208,
        facing: 'right',
      },
      lake: {
        x: 584,
        y: 208,
        facing: 'left',
      },
    },
  },
  lake: {
    id: 'lake',
    name: 'The Moonlight Lake',
    unlockThreshold: 13,
    letterCount: 7,
    paletteKey: 'night',
    musicKey: 'bgm_lake',
    mapCols: 42,
    mapRows: 28,
    widthPx: 672,
    heightPx: 448,
    defaultSpawn: {
      x: 56,
      y: 224,
      facing: 'right',
    },
    entrySpawns: {
      meadow: {
        x: 56,
        y: 224,
        facing: 'right',
      },
      garden: {
        x: 616,
        y: 160,
        facing: 'left',
      },
    },
  },
  garden: {
    id: 'garden',
    name: 'The Cherry Blossom Garden',
    unlockThreshold: 20,
    letterCount: 6,
    paletteKey: 'romantic',
    musicKey: 'bgm_garden',
    mapCols: 36,
    mapRows: 24,
    widthPx: 576,
    heightPx: 384,
    defaultSpawn: {
      x: 288,
      y: 328,
      facing: 'up',
    },
    entrySpawns: {
      lake: {
        x: 288,
        y: 328,
        facing: 'up',
      },
    },
  },
};

export const AREA_GATES: Record<AreaId, readonly AreaGateDefinition[]> = {
  bedroom: [
    {
      id: 'bedroom_to_meadow',
      fromArea: 'bedroom',
      targetArea: 'meadow',
      label: 'Front Door to The Flower Meadow',
      x: 192,
      y: 244,
      width: 32,
      height: 16,
      requiredCount: AREAS.meadow.unlockThreshold,
    },
  ],
  meadow: [
    {
      id: 'meadow_to_bedroom',
      fromArea: 'meadow',
      targetArea: 'bedroom',
      label: 'Cottage Door to The Little Bedroom',
      x: 16,
      y: 208,
      width: 16,
      height: 32,
      requiredCount: AREAS.bedroom.unlockThreshold,
    },
    {
      id: 'meadow_to_lake',
      fromArea: 'meadow',
      targetArea: 'lake',
      label: 'Wooden Gate to The Moonlight Lake',
      x: 624,
      y: 208,
      width: 16,
      height: 32,
      requiredCount: AREAS.lake.unlockThreshold,
    },
  ],
  lake: [
    {
      id: 'lake_to_meadow',
      fromArea: 'lake',
      targetArea: 'meadow',
      label: 'Path to The Flower Meadow',
      x: 16,
      y: 224,
      width: 16,
      height: 32,
      requiredCount: AREAS.meadow.unlockThreshold,
    },
    {
      id: 'lake_to_garden',
      fromArea: 'lake',
      targetArea: 'garden',
      label: 'Blossom Gate to The Cherry Blossom Garden',
      x: 656,
      y: 160,
      width: 16,
      height: 32,
      requiredCount: AREAS.garden.unlockThreshold,
    },
  ],
  garden: [
    {
      id: 'garden_to_lake',
      fromArea: 'garden',
      targetArea: 'lake',
      label: 'South Path to The Moonlight Lake',
      x: 288,
      y: 368,
      width: 32,
      height: 16,
      requiredCount: AREAS.lake.unlockThreshold,
    },
  ],
};

export function isAreaId(value: unknown): value is AreaId {
  return value === 'bedroom' || value === 'meadow' || value === 'lake' || value === 'garden';
}

export function getUnlockedAreasForCount(collectedCount: number): AreaId[] {
  const safeCount = Number.isFinite(collectedCount) ? Math.max(0, Math.floor(collectedCount)) : 0;
  return AREA_ORDER.filter((areaId) => safeCount >= AREAS[areaId].unlockThreshold);
}

export function clampPositionToArea(
  areaId: AreaId,
  x: number,
  y: number
): { x: number; y: number } {
  const area = AREAS[areaId];
  const minX = TILE_SIZE;
  const maxX = area.widthPx - TILE_SIZE;
  const minY = TILE_SIZE;
  const maxY = area.heightPx - TILE_SIZE;

  const safeX = Number.isFinite(x) ? Math.min(maxX, Math.max(minX, x)) : area.defaultSpawn.x;
  const safeY = Number.isFinite(y) ? Math.min(maxY, Math.max(minY, y)) : area.defaultSpawn.y;

  return { x: safeX, y: safeY };
}

export function formatGateLockedMessage(
  fromArea: AreaId,
  targetArea: AreaId,
  requiredCount: number,
  currentCount: number
): string {
  const clampedCurrent = Math.max(0, Math.min(TOTAL_LETTERS, currentCount));
  if (fromArea === 'bedroom' && targetArea === 'meadow') {
    return `Collect ${requiredCount} letters in The Little Bedroom to step outside (${clampedCurrent}/${requiredCount}).`;
  }
  return `Collect ${requiredCount} letters to open the path to ${AREAS[targetArea].name} (${clampedCurrent}/${requiredCount}).`;
}
