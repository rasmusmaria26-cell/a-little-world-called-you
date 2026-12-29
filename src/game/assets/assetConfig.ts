import type { AreaId, BgmTrackKey, FacingDirection, PaletteKey, SfxKey } from '../../shared/types.ts';

export const ASSET_PALETTES: Record<
  PaletteKey,
  {
    primary: string;
    secondary: string;
    accent: string;
  }
> = {
  meadow: {
    primary: '#C6D8A7',
    secondary: '#A9C7B5',
    accent: '#263B35',
  },
  romantic: {
    primary: '#E8AFC0',
    secondary: '#B8A9D6',
    accent: '#F5D8DB',
  },
  warm: {
    primary: '#D9A86C',
    secondary: '#E8CFA7',
    accent: '#4A4039',
  },
  night: {
    primary: '#899BC7',
    secondary: '#D8B7D8',
    accent: '#26334D',
  },
};

export const SPRITE_KEYS = {
  player: 'player',
  girlfriend: 'girlfriend',
  letter: 'letter',
  gift: 'gift',
  cherryTree: 'cherry_tree',
  treeOak: 'tree_oak',
  treePine: 'tree_pine',
  treeWillow: 'tree_willow',
  treeSakuraSmall: 'tree_sakura_small',
  bird: 'bird',
  fish: 'fish',
  picnicBlanket: 'picnic_blanket',
  teaTray: 'tea_tray',
  particles: 'particles',
  butterfly: 'butterfly',
} as const;

export const TILESET_KEYS: Record<AreaId, string> = {
  bedroom: 'tiles_bedroom',
  meadow: 'tiles_meadow',
  lake: 'tiles_lake',
  garden: 'tiles_garden',
};

export const SPRITESHEET_FRAMES = {
  player: {
    frameWidth: 16,
    frameHeight: 32,
    columns: 3,
    rows: 4,
    totalFrames: 12,
  },
  girlfriend: {
    frameWidth: 16,
    frameHeight: 32,
    columns: 3,
    rows: 4,
    totalFrames: 12,
  },
  letter: {
    frameWidth: 16,
    frameHeight: 16,
    uncollectedFrame: 0,
    collectedFrame: 1,
    totalFrames: 2,
  },
  gift: {
    frameWidth: 16,
    frameHeight: 16,
    closedFrame: 0,
    openFrame: 1,
    totalFrames: 2,
  },
  particles: {
    frameWidth: 16,
    frameHeight: 16,
    heartFrame: 0,
    petalFrame: 1,
    sparkleFrame: 2,
    alertFrame: 3,
    totalFrames: 4,
  },
  cherryTree: {
    width: 64,
    height: 64,
  },
  bird: {
    frameWidth: 8,
    frameHeight: 8,
    totalFrames: 4,
  },
  fish: {
    frameWidth: 12,
    frameHeight: 8,
    totalFrames: 2,
  },
  butterfly: {
    width: 8,
    height: 8,
  },
  tileset: {
    tileWidth: 16,
    tileHeight: 16,
    columns: 8,
    rows: 3,
    margin: 0,
    spacing: 0,
    totalTiles: 24,
  },
} as const;

export interface PlayerAnimConfig {
  key: string;
  frames: readonly number[];
  frameRate: number;
  repeat: number;
}

export const PLAYER_ANIMATIONS: Record<
  FacingDirection,
  { idle: PlayerAnimConfig; walk: PlayerAnimConfig }
> = {
  down: {
    idle: { key: 'player-idle-down', frames: [0], frameRate: 1, repeat: 0 },
    walk: { key: 'player-walk-down', frames: [1, 0, 2, 0], frameRate: 8, repeat: -1 },
  },
  left: {
    idle: { key: 'player-idle-left', frames: [3], frameRate: 1, repeat: 0 },
    walk: { key: 'player-walk-left', frames: [4, 3, 5, 3], frameRate: 8, repeat: -1 },
  },
  right: {
    idle: { key: 'player-idle-right', frames: [6], frameRate: 1, repeat: 0 },
    walk: { key: 'player-walk-right', frames: [7, 6, 8, 6], frameRate: 8, repeat: -1 },
  },
  up: {
    idle: { key: 'player-idle-up', frames: [9], frameRate: 1, repeat: 0 },
    walk: { key: 'player-walk-up', frames: [10, 9, 11, 9], frameRate: 8, repeat: -1 },
  },
};

export const GIRLFRIEND_ANIMATIONS: Record<
  FacingDirection,
  { idle: PlayerAnimConfig; walk: PlayerAnimConfig }
> = {
  down: {
    idle: { key: 'girlfriend-idle-down', frames: [0], frameRate: 1, repeat: 0 },
    walk: { key: 'girlfriend-walk-down', frames: [1, 0, 2, 0], frameRate: 7, repeat: -1 },
  },
  left: {
    idle: { key: 'girlfriend-idle-left', frames: [3], frameRate: 1, repeat: 0 },
    walk: { key: 'girlfriend-walk-left', frames: [4, 3, 5, 3], frameRate: 7, repeat: -1 },
  },
  right: {
    idle: { key: 'girlfriend-idle-right', frames: [6], frameRate: 1, repeat: 0 },
    walk: { key: 'girlfriend-walk-right', frames: [7, 6, 8, 6], frameRate: 7, repeat: -1 },
  },
  up: {
    idle: { key: 'girlfriend-idle-up', frames: [9], frameRate: 1, repeat: 0 },
    walk: { key: 'girlfriend-walk-up', frames: [10, 9, 11, 9], frameRate: 7, repeat: -1 },
  },
};

export const TILE_INDEX = {
  bedroom: {
    FLOOR_A: 0,
    FLOOR_B: 1,
    WALL_SOLID: 2,
    WALL_TRIM: 3,
    WINDOW: 4,
    RUG_LEFT: 5,
    RUG_CENTER: 6,
    RUG_RIGHT: 7,
    BED_TOP: 8,
    BED_BOTTOM: 9,
    DESK_LEFT: 10,
    DESK_RIGHT: 11,
    CHAIR: 12,
    BOOKSHELF_TOP: 13,
    BOOKSHELF_BOTTOM: 14,
    PLANT: 15,
    PICTURE: 16,
    LAMP: 17,
    DOOR_LOCKED: 18,
    DOOR_OPEN: 19,
    SMALL_TABLE: 20,
    NIGHTSTAND: 21,
    FLOOR_MAT: 22,
    STOOL: 23,
  },
  meadow: {
    GRASS_A: 0,
    GRASS_B: 1,
    PATH_DIRT: 2,
    PATH_EDGE: 3,
    FLOWERS_PINK: 4,
    FLOWERS_WHITE: 5,
    TREE_CANOPY: 6,
    TREE_TRUNK: 7,
    BUSH: 8,
    FENCE_HORIZ: 9,
    FENCE_VERT: 10,
    FENCE_POST: 11,
    ROCK: 12,
    BENCH_LEFT: 13,
    BENCH_RIGHT: 14,
    COTTAGE_WALL: 15,
    COTTAGE_ROOF: 16,
    COTTAGE_DOOR: 17,
    GATE_LOCKED: 18,
    GATE_OPEN: 19,
    SIGNPOST: 20,
    STEPPING_STONES: 21,
    SPROUTS: 22,
    LOG: 23,
  },
  lake: {
    GRASS_A: 0,
    GRASS_B: 1,
    STONE_PATH: 2,
    SHORE_PATH: 3,
    WATER_A: 4,
    WATER_B: 5,
    SHORE_TOP: 6,
    SHORE_SIDE: 7,
    BRIDGE_DECK: 8,
    BRIDGE_TOP_RAIL: 9,
    BRIDGE_BOT_RAIL: 10,
    BRIDGE_VERT_RAIL: 11,
    TREE_CANOPY: 12,
    TREE_TRUNK: 13,
    LANTERN_UNLIT: 14,
    LANTERN_LIT: 15,
    ROCK: 16,
    BUSH: 17,
    GATE_LOCKED: 18,
    GATE_OPEN: 19,
    BENCH: 20,
    WATER_ROCK: 21,
    FENCE_POST: 22,
    NIGHT_FLOWER: 23,
  },
  garden: {
    GRASS_A: 0,
    GRASS_B: 1,
    PETAL_PATH: 2,
    STEPPING_STONES: 3,
    FLOWERS_PINK: 4,
    FLOWERS_LAVENDER: 5,
    TREE_CANOPY: 6,
    TREE_TRUNK: 7,
    BUSH: 8,
    BENCH_LEFT: 9,
    BENCH_RIGHT: 10,
    LANTERN_LIT: 11,
    ROCK: 12,
    FENCE_HORIZ: 13,
    FENCE_POST: 14,
    GATE_OPEN: 15,
    PETAL_CLUSTER: 16,
    SIGNPOST: 17,
    PLANTER: 18,
    SPROUTS: 19,
    STONE_BORDER: 20,
    HEDGE: 21,
    LANTERN_POST_TOP: 22,
    LANTERN_POST_BASE: 23,
  },
} as const;

export const BGM_PATHS: Record<BgmTrackKey, string> = {
  bgm_bedroom: './assets/audio/bgm_bedroom.ogg',
  bgm_meadow: './assets/audio/bgm_meadow.ogg',
  bgm_lake: './assets/audio/bgm_lake.ogg',
  bgm_garden: './assets/audio/bgm_garden.ogg',
};

export const SFX_PATHS: Partial<Record<SfxKey, string>> = {
  sfx_letter_collect: './assets/audio/sfx_letter_collect.ogg',
  sfx_ui_click: './assets/audio/sfx_ui_click.ogg',
  sfx_birthday_ending: './assets/audio/sfx_birthday_ending.ogg',
  sfx_gate_locked: './assets/audio/sfx_gate_locked.ogg',
  sfx_area_transition: './assets/audio/sfx_area_transition.ogg',
};
