import type { AreaId } from '../shared/types.ts';

/**
 * PERSONAL A–Z BIRTHDAY LETTERS (1–26)
 * ---------------------------------------------------------------------------
 * Area distribution:
 * - Letters 1–6:   The Little Bedroom (`bedroom`)
 * - Letters 7–13:  The Flower Meadow (`meadow`)
 * - Letters 14–20: The Moonlight Lake (`lake`)
 * - Letters 21–26: The Cherry Blossom Garden (`garden`)
 */
export interface LetterDefinition {
  id: number;
  area: AreaId;
  tileX: number;
  tileY: number;
  message: string;
  /** Optional furniture/spot name when hidden inside drawers, cupboards, etc. */
  hiddenLabel?: string;
}

export const LETTERS: readonly LetterDefinition[] = [
  // The Little Bedroom (6 letters hidden inside cozy furniture! Map 16x11)
  {
    id: 1,
    area: 'bedroom',
    tileX: 1.5,
    tileY: 2.3,
    hiddenLabel: 'Bed Pillow',
    message: 'Another year, another reason to love you more.',
  },
  {
    id: 2,
    area: 'bedroom',
    tileX: 3,
    tileY: 2.3,
    hiddenLabel: 'Nightstand Drawer',
    message: 'Being with you is my favourite part of life.',
  },
  {
    id: 3,
    area: 'bedroom',
    tileX: 6.5,
    tileY: 2.3,
    hiddenLabel: 'Bookshelf',
    message: "Can't imagine my life without you.",
  },
  {
    id: 4,
    area: 'bedroom',
    tileX: 10.5,
    tileY: 2.3,
    hiddenLabel: 'Desk Drawer',
    message: 'Dependable and trust-worthy, my go to person.',
  },
  {
    id: 5,
    area: 'bedroom',
    tileX: 13.5,
    tileY: 2.3,
    hiddenLabel: 'Wardrobe Cupboard',
    message: 'Every day, I want to spend with you.',
  },
  {
    id: 6,
    area: 'bedroom',
    tileX: 1.5,
    tileY: 6.2,
    hiddenLabel: 'Side Chest',
    message: 'Forever, I want you by my side.',
  },

  // The Flower Meadow (7 letters: 7–13, map 40x26)
  {
    id: 7,
    area: 'meadow',
    tileX: 8,
    tileY: 7,
    message: 'Growing old with you and laughing at our silly stuffs.',
  },
  {
    id: 8,
    area: 'meadow',
    tileX: 15,
    tileY: 5,
    message: 'Happiness looks perfect on you.',
  },
  {
    id: 9,
    area: 'meadow',
    tileX: 21,
    tileY: 11,
    message: "It's my thangapulla's day! Hope all your dreams come true.",
  },
  {
    id: 10,
    area: 'meadow',
    tileX: 11,
    tileY: 19,
    message: 'Just the thought of you make me smile.',
  },
  {
    id: 11,
    area: 'meadow',
    tileX: 27,
    tileY: 18,
    message: "Keep in mind that, I'll always be there for you.",
  },
  {
    id: 12,
    area: 'meadow',
    tileX: 32,
    tileY: 7,
    message: 'Lots of love from my heart it will always choose you.',
  },
  {
    id: 13,
    area: 'meadow',
    tileX: 35,
    tileY: 15,
    message: 'May your day be as special as you are.',
  },

  // The Moonlight Lake (7 letters: 14–20, map 42x28)
  {
    id: 14,
    area: 'lake',
    tileX: 6,
    tileY: 8,
    message: 'No distance can change what you mean to me.',
  },
  {
    id: 15,
    area: 'lake',
    tileX: 14,
    tileY: 6,
    message: 'One in a million, irreplaceable.',
  },
  {
    id: 16,
    area: 'lake',
    tileX: 21,
    tileY: 14,
    message: 'Promise to stand beside you through every chapter.',
  },
  {
    id: 17,
    area: 'lake',
    tileX: 11,
    tileY: 22,
    message: 'Quite simply, you are MY DAYMAKER.',
  },
  {
    id: 18,
    area: 'lake',
    tileX: 29,
    tileY: 22,
    message: 'Remember, you are loved by me.',
  },
  {
    id: 19,
    area: 'lake',
    tileX: 34,
    tileY: 19,
    message: 'So lucky to call you mine.',
  },
  {
    id: 20,
    area: 'lake',
    tileX: 36,
    tileY: 7,
    message: 'Thousand wishes for your beautiful future thangamaeee.',
  },

  // The Cherry Blossom Garden (6 letters: 21–26, map 36x24)
  {
    id: 21,
    area: 'garden',
    tileX: 8,
    tileY: 17,
    message: 'U are my unexpected beginning.',
  },
  {
    id: 22,
    area: 'garden',
    tileX: 27,
    tileY: 17,
    message: 'Very happieee birthday to my man!',
  },
  {
    id: 23,
    area: 'garden',
    tileX: 7,
    tileY: 9,
    message: 'Wishing you endless happiness and success.',
  },
  {
    id: 24,
    area: 'garden',
    tileX: 28,
    tileY: 9,
    message: 'XOXO! Sending you unlimited kisses.',
  },
  {
    id: 25,
    area: 'garden',
    tileX: 13,
    tileY: 13,
    message: 'You can make my ordinary days as special.',
  },
  {
    id: 26,
    area: 'garden',
    tileX: 23,
    tileY: 13,
    message: 'Zero doubts, I want you in all my tomorrows.',
  },
];

export function getLettersForArea(area: AreaId): LetterDefinition[] {
  return LETTERS.filter((letter) => letter.area === area);
}

export function getLetterById(id: number): LetterDefinition | undefined {
  return LETTERS.find((letter) => letter.id === id);
}
