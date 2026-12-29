export type AreaId = 'bedroom' | 'meadow' | 'lake' | 'garden';

export type FacingDirection = 'up' | 'down' | 'left' | 'right';

export type PaletteKey = 'warm' | 'meadow' | 'night' | 'romantic';

export type BgmTrackKey = 'bgm_bedroom' | 'bgm_meadow' | 'bgm_lake' | 'bgm_garden';

export type AmbienceKey = 'amb_meadow' | 'amb_lake' | 'amb_garden';

export type SfxKey =
  | 'sfx_letter_collect'
  | 'sfx_ui_click'
  | 'sfx_birthday_ending'
  | 'sfx_gate_locked'
  | 'sfx_area_transition'
  | 'sfx_water_splash'
  | 'sfx_camera_shutter';

export interface KeepsakeMemory {
  dateId: string;
  title: string;
  area: AreaId;
  caption: string;
  savedAt: number;
}

export interface AreaSpawn {
  x: number;
  y: number;
  facing: FacingDirection;
}

export interface AreaGateDefinition {
  id: string;
  fromArea: AreaId;
  targetArea: AreaId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  requiredCount: number;
}

export interface AreaDefinition {
  id: AreaId;
  name: string;
  unlockThreshold: number;
  letterCount: number;
  paletteKey: PaletteKey;
  musicKey: BgmTrackKey;
  mapCols: number;
  mapRows: number;
  widthPx: number;
  heightPx: number;
  defaultSpawn: AreaSpawn;
  entrySpawns: Partial<Record<AreaId, AreaSpawn>>;
}

export interface AudioConfig {
  muted: boolean;
  volume: number;
  ambienceVolume?: number;
}

export interface SaveState {
  version: 1;
  journeyStarted: boolean;
  collectedLetterIds: number[];
  currentArea: AreaId;
  playerPosition: { x: number; y: number };
  unlockedAreas: AreaId[];
  audio: AudioConfig;
  endingCompleted: boolean;
  updatedAt: number;
}

export type PauseReason = 'letter' | 'dialog' | 'ending' | 'menu';

export type InteractKind = 'letter' | 'gate' | 'gift';

export interface DiagnosticSnapshot {
  screen: 'menu' | 'playing' | 'ending';
  endingWorldPhase: 'idle' | 'animating' | 'heart-complete';
  area: AreaId;
  areaBounds: { width: number; height: number };
  player: {
    x: number;
    y: number;
    facing: FacingDirection;
    moving: boolean;
    movementPaused: boolean;
  };
  camera: {
    scrollX: number;
    scrollY: number;
    width: number;
    height: number;
  };
  collectedCount: number;
  collectedLetterIds: number[];
  unlockedAreas: AreaId[];
  nearbyTarget: {
    kind: InteractKind;
    id?: number;
    x: number;
    y: number;
  } | null;
  areaLetters: Array<{
    id: number;
    x: number;
    y: number;
    collected: boolean;
  }>;
  areaGates: Array<{
    id: string;
    targetArea: AreaId;
    x: number;
    y: number;
    locked: boolean;
    requiredCount: number;
  }>;
  giftPosition: {
    x: number;
    y: number;
    interactive: boolean;
  } | null;
  audio: {
    unlocked: boolean;
    muted: boolean;
    volume: number;
    currentTrack: string | null;
  };
  activeEmittersCount: number;
}

export interface AssetManifestEntry {
  key: string;
  filename: string;
  kind: 'image' | 'spritesheet' | 'audio';
  path: string;
  dimensions: string;
  format: string;
  source: string;
  license: string;
  isPlaceholder: boolean;
  notes?: string;
}
