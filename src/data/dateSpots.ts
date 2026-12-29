import type { AreaId, FacingDirection } from '../shared/types.ts';

export interface DateActionDefinition {
  id:
    | 'sip_tea'
    | 'play_music'
    | 'hold_hands'
    | 'share_cupcake'
    | 'butterflies'
    | 'blow_dandelions'
    | 'make_wish'
    | 'release_lantern'
    | 'petal_shower'
    | 'light_lanterns'
    | 'cuddle';
  label: string;
  reaction: string;
}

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
  actions: readonly DateActionDefinition[];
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
      'Two warm mugs of tea, golden afternoon light, and nowhere else in the world I would rather be.',
    propKey: 'tea_tray',
    actions: [
      {
        id: 'sip_tea',
        label: 'Clink Mugs',
        reaction: "Clink! Here's to a thousand cozy mornings together",
      },
      {
        id: 'play_music',
        label: 'Play Music',
        reaction: 'Our favorite melody filling the sunlit room.',
      },
      {
        id: 'hold_hands',
        label: 'Hold Hands',
        reaction: 'Warm hands, warm tea, and my favorite laugh.',
      },
    ],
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
    actions: [
      {
        id: 'share_cupcake',
        label: 'Share Cupcake',
        reaction: 'You always get the sweetest bite first!',
      },
      {
        id: 'butterflies',
        label: 'Call Butterflies',
        reaction: 'Even the butterflies came over to say happy birthday!',
      },
      {
        id: 'blow_dandelions',
        label: 'Blow Dandelions',
        reaction: 'Watching little wishes drift across the sunny breeze.',
      },
    ],
  },
  {
    id: 'lake_moon',
    area: 'lake',
    title: 'Moonlight Boat Ride',
    tileX: 15,
    tileY: 9,
    boyPos: { x: 260, y: 148, facing: 'up' },
    girlPos: { x: 272, y: 148, facing: 'up' },
    message:
      'Drifting across the quiet lake in our little boat, watching the moon shimmer on the water together.',
    actions: [
      {
        id: 'make_wish',
        label: 'Make a Wish',
        reaction: 'A shooting star! I already know who I wished for',
      },
      {
        id: 'release_lantern',
        label: 'Release Lantern',
        reaction: 'Watching our warm lantern float straight up to the moon.',
      },
      {
        id: 'hold_hands',
        label: 'Hold Hands',
        reaction: 'Side by side beneath the quiet moonlit sky.',
      },
    ],
  },
  {
    id: 'garden_bench',
    area: 'garden',
    title: 'Cherry Blossom Bench Date',
    tileX: 11.5,
    tileY: 15,
    boyPos: { x: 11 * 16 + 4, y: 15 * 16 + 2, facing: 'down' },
    girlPos: { x: 12 * 16 + 12, y: 15 * 16 + 2, facing: 'down' },
    message:
      'Seated together beneath falling sakura petals and twinkling fairy lights, every wish still leads straight to you.',
    actions: [
      {
        id: 'petal_shower',
        label: 'Petal Shower',
        reaction: 'A breeze of pink blossoms just for us!',
      },
      {
        id: 'light_lanterns',
        label: 'Light Lanterns',
        reaction: 'Warm golden light glowing up through the cherry tree.',
      },
      {
        id: 'cuddle',
        label: 'Lean In',
        reaction: 'My favorite place in every season is right next to you.',
      },
    ],
  },
];

export function getDateSpotForArea(area: AreaId): DateSpotDefinition | undefined {
  return DATE_SPOTS.find((spot) => spot.area === area);
}

export function getDateSpotById(id: string): DateSpotDefinition | undefined {
  return DATE_SPOTS.find((spot) => spot.id === id);
}
