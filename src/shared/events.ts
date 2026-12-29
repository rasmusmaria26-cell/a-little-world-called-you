import type { AreaId, InteractKind, PauseReason, SaveState } from './types.ts';

export interface GameEvents {
  // React -> Phaser
  'game:start-new': SaveState;
  'game:continue': SaveState;
  'game:return-menu': undefined;
  'game:pause-movement': { reason: PauseReason };
  'game:resume-movement': { reason: PauseReason };
  'input:virtual-joystick': { x: number; y: number; active: boolean };
  'input:interact': undefined;
  'ending:revisit': undefined;
  'debug:teleport-area': AreaId;
  'debug:set-save': SaveState;
  'debug:trigger-ending': undefined;

  // Phaser -> React
  'world:ready': { area: AreaId; x: number; y: number };
  'world:area-changed': { area: AreaId; areaName: string; unlockedAreas: AreaId[] };
  'world:player-position': { area: AreaId; x: number; y: number; moving: boolean };
  'world:interact-prompt': {
    visible: boolean;
    kind: InteractKind | null;
    label: string;
    targetId?: number;
  };
  'world:gate-locked': {
    targetArea: AreaId;
    requiredCount: number;
    currentCount: number;
    message: string;
  };
  'letter:open': {
    letterId: number;
    alreadyCollected: boolean;
    originX?: number;
    originY?: number;
  };
  'date:open': {
    dateId: string;
    title: string;
    area: AreaId;
    message: string;
  };
  'date:action': {
    dateId: string;
    actionId: string;
  };
  'date:close': undefined;
  'gift:triggered': undefined;
  'ending:ready': undefined;
}

export type GameEventName = keyof GameEvents;
export type GameEventHandler<K extends GameEventName> = (payload: GameEvents[K]) => void;

type VoidPayloadEvent = {
  [K in GameEventName]: GameEvents[K] extends undefined ? K : never;
}[GameEventName];

type NonVoidPayloadEvent = Exclude<GameEventName, VoidPayloadEvent>;

export class GameEventBus {
  private listeners = new Map<GameEventName, Set<(payload: unknown) => void>>();

  on<K extends GameEventName>(event: K, handler: GameEventHandler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = handler as (payload: unknown) => void;
    set.add(wrapped);
    return () => {
      this.off(event, handler);
    };
  }

  off<K extends GameEventName>(event: K, handler: GameEventHandler<K>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as (payload: unknown) => void);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends VoidPayloadEvent>(event: K): void;
  emit<K extends NonVoidPayloadEvent>(event: K, payload: GameEvents[K]): void;
  emit<K extends GameEventName>(event: K, payload?: GameEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    for (const handler of [...set]) {
      handler(payload as GameEvents[K]);
    }
  }

  clear(event?: GameEventName): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

export const gameEventBus = new GameEventBus();
