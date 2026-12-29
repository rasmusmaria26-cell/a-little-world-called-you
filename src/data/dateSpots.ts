import type { AreaId, FacingDirection } from '../shared/types.ts';

export interface DateSpotDefinition {
  id: string;
  area: AreaId;
  title: string;
  tileX: number;
  tileY: number;
  boyPos: { x: number; y: number; facing: FacingDirection };
  girlPos: { x: number; y: number; facing: FacingDirection };
  message: string;
  propKey?: 'picnic_blanket' | 'tea_tray';
}

export const DATE_SPOTS: readonly DateSpotDefinition[] = [
  {
    id: 'bedroom_tea',
    area: 'bedroom',
    title: 'Cozy Tea Corner',
    tileX: 11.5,
    tileY: 7,
    boyPos: { x: 11 * 16 + 2, y: 7.5 * 16 + 4, facing: 'right' },
    girlPos: { x: 12 * 16 + 14, y: 7.5 * 16 + 4, facing: 'left' },
    message:
      'Two warm mugs of tea, your favorite quiet room, and nowhere else in the world I would rather be.',
    propKey: 'tea_tray',
  },
  {
    id: 'meadow_picnic',
    area: 'meadow',
    title: 'Sunny Meadow Picnic',
    tileX: 19,
    tileY: 16,
    boyPos: { x: 18 * 16 + 6, y: 16 * 16 + 14, facing: 'right' },
    girlPos: { x: 20 * 16 + 10, y: 16 * 16 + 14, facing: 'left' },
    message:
      'A checkered blanket in the sunshine, sweet cupcakes, birdsong in the breeze, and endless laughter with you.',
    propKey: 'picnic_blanket',
  },
  {
    id: 'lake_moon',
    area: 'lake',
    title: 'Moon-Watching on the Bridge',
    tileX: 21,
    tileY: 13,
    boyPos: { x: 20 * 16 + 14, y: 13 * 16 + 10, facing: 'up' },
    girlPos: { x: 21 * 16 + 18, y: 13 * 16 + 10, facing: 'up' },
    message:
      'Right here on the wooden bridge, watching the moonlight shimmer on the water with my favorite person.',
  },
  {
    id: 'garden_bench',
    area: 'garden',
    title: 'Cherry Blossom Bench Date',
    tileX: 11.5,
    tileY: 16,
    boyPos: { x: 11 * 16 + 4, y: 16 * 16 + 4, facing: 'right' },
    girlPos: { x: 12 * 16 + 12, y: 16 * 16 + 4, facing: 'left' },
    message:
      'Beneath falling sakura petals and twinkling fairy lights, every single wish still leads straight back to you.',
  },
];

export function getDateSpotForArea(area: AreaId): DateSpotDefinition | undefined {
  return DATE_SPOTS.find((spot) => spot.area === area);
}
