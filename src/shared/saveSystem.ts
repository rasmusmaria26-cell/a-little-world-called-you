import {
  AREAS,
  TOTAL_LETTERS,
  clampPositionToArea,
  getUnlockedAreasForCount,
  isAreaId,
} from './areas.ts';
import type { AreaId, AudioConfig, KeepsakeMemory, SaveState } from './types.ts';

export const SAVE_STORAGE_KEY = 'alwcy_save_v1';
export const AUDIO_STORAGE_KEY = 'alwcy_audio_v1';
export const KEEPSAKE_STORAGE_KEY = 'alwcy_keepsakes_v1';

export function loadKeepsakes(): KeepsakeMemory[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(KEEPSAKE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is KeepsakeMemory =>
        isRecord(item) &&
        typeof item.dateId === 'string' &&
        typeof item.title === 'string' &&
        isAreaId(item.area) &&
        typeof item.caption === 'string' &&
        typeof item.savedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveKeepsake(memory: KeepsakeMemory): KeepsakeMemory[] {
  const existing = loadKeepsakes().filter((m) => m.dateId !== memory.dateId);
  const next = [memory, ...existing];
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(KEEPSAKE_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors gracefully.
  }
  return next;
}

export const DEFAULT_AUDIO_CONFIG: AudioConfig = {
  muted: false,
  volume: 0.7,
  ambienceVolume: 0.45,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function sanitizeAudioConfig(raw: unknown, fallback: AudioConfig = DEFAULT_AUDIO_CONFIG): AudioConfig {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  const muted = typeof raw.muted === 'boolean' ? raw.muted : fallback.muted;
  const rawVolume = typeof raw.volume === 'number' && Number.isFinite(raw.volume) ? raw.volume : fallback.volume;
  const volume = Math.min(1, Math.max(0, Math.round(rawVolume * 100) / 100));
  const fallbackAmb = fallback.ambienceVolume ?? 0.45;
  const rawAmb = typeof raw.ambienceVolume === 'number' && Number.isFinite(raw.ambienceVolume) ? raw.ambienceVolume : fallbackAmb;
  const ambienceVolume = Math.min(1, Math.max(0, Math.round(rawAmb * 100) / 100));
  return { muted, volume, ambienceVolume };
}

export function loadAudioConfig(): AudioConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_AUDIO_CONFIG };
    }
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_AUDIO_CONFIG };
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeAudioConfig(parsed, DEFAULT_AUDIO_CONFIG);
  } catch {
    return { ...DEFAULT_AUDIO_CONFIG };
  }
}

export function saveAudioConfig(config: AudioConfig): AudioConfig {
  const sanitized = sanitizeAudioConfig(config, DEFAULT_AUDIO_CONFIG);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(sanitized));
      const existingRaw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (existingRaw) {
        const parsed: unknown = JSON.parse(existingRaw);
        const validated = validateSaveState(parsed);
        if (validated) {
          const updated: SaveState = {
            ...validated,
            audio: sanitized,
            updatedAt: Date.now(),
          };
          window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
        }
      }
    }
  } catch {
    // Ignore storage quota or private-mode access errors gracefully.
  }
  return sanitized;
}

export function validateSaveState(raw: unknown): SaveState | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (raw.version !== 1) {
    return null;
  }
  if (typeof raw.journeyStarted !== 'boolean') {
    return null;
  }
  if (!Array.isArray(raw.collectedLetterIds)) {
    return null;
  }

  const dedupedIds = new Set<number>();
  for (const item of raw.collectedLetterIds) {
    if (
      typeof item === 'number' &&
      Number.isInteger(item) &&
      item >= 1 &&
      item <= TOTAL_LETTERS
    ) {
      dedupedIds.add(item);
    }
  }
  const collectedLetterIds = Array.from(dedupedIds).sort((a, b) => a - b);
  const unlockedAreas = getUnlockedAreasForCount(collectedLetterIds.length);

  let currentArea: AreaId = 'bedroom';
  let areaWasReset = false;
  if (isAreaId(raw.currentArea) && unlockedAreas.includes(raw.currentArea)) {
    currentArea = raw.currentArea;
  } else {
    currentArea = 'bedroom';
    areaWasReset = true;
  }

  let playerPosition: { x: number; y: number };
  if (
    !areaWasReset &&
    isRecord(raw.playerPosition) &&
    typeof raw.playerPosition.x === 'number' &&
    typeof raw.playerPosition.y === 'number' &&
    Number.isFinite(raw.playerPosition.x) &&
    Number.isFinite(raw.playerPosition.y)
  ) {
    playerPosition = clampPositionToArea(
      currentArea,
      raw.playerPosition.x,
      raw.playerPosition.y
    );
  } else {
    const spawn = AREAS[currentArea].defaultSpawn;
    playerPosition = { x: spawn.x, y: spawn.y };
  }

  const fallbackAudio = loadAudioConfig();
  const audio = sanitizeAudioConfig(raw.audio, fallbackAudio);

  const endingCompleted =
    typeof raw.endingCompleted === 'boolean' &&
    raw.endingCompleted &&
    collectedLetterIds.length === TOTAL_LETTERS;

  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
      ? raw.updatedAt
      : Date.now();

  return {
    version: 1,
    journeyStarted: raw.journeyStarted,
    collectedLetterIds,
    currentArea,
    playerPosition,
    unlockedAreas,
    audio,
    endingCompleted,
    updatedAt,
  };
}

export function loadSaveState(): SaveState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return validateSaveState(parsed);
  } catch {
    return null;
  }
}

export function saveGameState(state: SaveState): SaveState {
  const normalized = validateSaveState(state) ?? createNewSaveState(state.audio);
  const finalState: SaveState = {
    ...normalized,
    updatedAt: Date.now(),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(finalState));
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(finalState.audio));
    }
  } catch {
    // Ignore storage quota or private-mode access errors gracefully.
  }

  return finalState;
}

export function hasValidSave(): boolean {
  const save = loadSaveState();
  return save !== null && save.journeyStarted === true;
}

export function createNewSaveState(audio?: AudioConfig): SaveState {
  const resolvedAudio = sanitizeAudioConfig(audio ?? loadAudioConfig(), DEFAULT_AUDIO_CONFIG);
  const spawn = AREAS.bedroom.defaultSpawn;
  return {
    version: 1,
    journeyStarted: true,
    collectedLetterIds: [],
    currentArea: 'bedroom',
    playerPosition: { x: spawn.x, y: spawn.y },
    unlockedAreas: ['bedroom'],
    audio: resolvedAudio,
    endingCompleted: false,
    updatedAt: Date.now(),
  };
}

export function resetSaveState(): SaveState {
  const existing = loadSaveState();
  const preservedAudio = existing ? existing.audio : loadAudioConfig();
  const fresh = createNewSaveState(preservedAudio);
  return saveGameState(fresh);
}
