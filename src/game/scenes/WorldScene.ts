import Phaser from 'phaser';
import { audioManager } from '../../audio/AudioManager.ts';
import {
  AREAS,
  AREA_GATES,
  GAME_HEIGHT,
  GAME_WIDTH,
  TOTAL_LETTERS,
  clampPositionToArea,
  formatGateLockedMessage,
  getUnlockedAreasForCount,
} from '../../shared/areas.ts';
import { gameEventBus } from '../../shared/events.ts';
import {
  createNewSaveState,
  loadSaveState,
  saveGameState,
} from '../../shared/saveSystem.ts';
import type {
  AreaId,
  DiagnosticSnapshot,
  FacingDirection,
  InteractKind,
  PauseReason,
  SaveState,
} from '../../shared/types.ts';
import { Companion } from '../entities/Companion.ts';
import { Player } from '../entities/Player.ts';
import { InputController } from '../systems/InputController.ts';
import { AmbientEffects } from '../world/AmbientEffects.ts';
import { AreaBuilder } from '../world/AreaBuilder.ts';
import {
  BOAT_CENTER_WORLD,
  BOAT_SHORE_EXIT_WORLD,
  BoatManager,
} from '../world/BoatManager.ts';
import { DateSceneEnhancer } from '../world/DateSceneEnhancer.ts';
import { DateSpotManager } from '../world/DateSpotManager.ts';
import { EndingManager } from '../world/EndingManager.ts';
import { LetterManager, LETTER_PROXIMITY_RADIUS_PX } from '../world/LetterManager.ts';
import { MoonSkyLayer } from '../world/MoonSkyLayer.ts';
import { TreeOverlay } from '../world/TreeOverlay.ts';
import { WildlifeManager } from '../world/WildlifeManager.ts';
import { WorldAtmosphere } from '../world/WorldAtmosphere.ts';
import { WorldPropsManager } from '../world/WorldPropsManager.ts';
import type { GateRuntime, GiftRuntime } from '../world/types.ts';
import { preloadAudioBuffers } from './BootScene.ts';

declare global {
  interface Window {
    __ALWCY_STATE__?: DiagnosticSnapshot;
  }
}

function cloneSave(save: SaveState): SaveState {
  return {
    ...save,
    collectedLetterIds: [...save.collectedLetterIds],
    unlockedAreas: [...save.unlockedAreas],
    playerPosition: { ...save.playerPosition },
    audio: { ...save.audio },
  };
}

export class WorldScene extends Phaser.Scene {
  private player: Player | null = null;
  private companion: Companion | null = null;
  private inputController: InputController | null = null;
  private areaBuilder = new AreaBuilder();
  private ambientEffects = new AmbientEffects();
  private worldAtmosphere = new WorldAtmosphere();
  private worldPropsManager = new WorldPropsManager();
  private treeOverlay = new TreeOverlay();
  private wildlifeManager = new WildlifeManager();
  private dateSpotManager = new DateSpotManager();
  private dateSceneEnhancer = new DateSceneEnhancer();
  private boatManager = new BoatManager();
  private moonSkyLayer = new MoonSkyLayer();
  private letterManager = new LetterManager();
  private activeDateId: string | null = null;
  private isBoatTransitioning = false;
  private endingManager = new EndingManager();

  private activePauseReasons = new Set<PauseReason>(['menu']);
  private screenState: 'menu' | 'playing' | 'ending' = 'menu';
  private endingWorldPhase: 'idle' | 'animating' | 'heart-complete' = 'idle';

  private currentAreaId: AreaId = 'bedroom';
  private currentSave: SaveState;
  private wasMoving = false;
  private lastPositionSaveMs = 0;
  private readonly positionSaveIntervalMs = 300;

  private gateTransitionCooldownUntil = 0;
  private lastGateWarnId: string | null = null;
  private lastGateWarnMs = 0;
  private currentNearbyTarget: {
    kind: InteractKind;
    id?: number;
    x: number;
    y: number;
  } | null = null;
  private lastPromptKey = '';

  private pendingStartCommand:
    | { kind: 'start-new' | 'continue'; save: SaveState }
    | null = null;
  private preCreateUnsubs: Array<() => void> = [];

  // Area-scoped resources tracked for leak-free cleanupArea()
  private currentTilemap: Phaser.Tilemaps.Tilemap | null = null;
  private currentGroundLayer: Phaser.Tilemaps.TilemapLayer | null = null;
  private collisionLayers: Phaser.Tilemaps.TilemapLayer[] = [];
  private areaColliders: Phaser.Physics.Arcade.Collider[] = [];
  private areaStaticGroups: Phaser.Physics.Arcade.StaticGroup[] = [];
  private areaObjects: Phaser.GameObjects.GameObject[] = [];
  private areaGates: GateRuntime[] = [];
  private currentGift: GiftRuntime | null = null;
  private areaEmitters: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private areaTweens: Phaser.Tweens.Tween[] = [];
  private areaTimers: Phaser.Time.TimerEvent[] = [];

  private unsubscribers: Array<() => void> = [];
  private isShutDown = false;
  private readonly onVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.flushPositionSave();
    }
  };
  private readonly onPageHide = (): void => {
    this.flushPositionSave();
  };

  constructor() {
    super({ key: 'WorldScene' });
    const loaded = loadSaveState();
    if (loaded) {
      this.currentSave = loaded;
    } else {
      const fresh = createNewSaveState();
      fresh.journeyStarted = false;
      this.currentSave = fresh;
    }

    // Buffer early React start/continue/pause events if emitted while BootScene is loading
    this.preCreateUnsubs.push(
      gameEventBus.on('game:start-new', (save) => {
        this.pendingStartCommand = { kind: 'start-new', save: cloneSave(save) };
      }),
      gameEventBus.on('game:continue', (save) => {
        this.pendingStartCommand = { kind: 'continue', save: cloneSave(save) };
      }),
      gameEventBus.on('game:return-menu', () => {
        this.pendingStartCommand = null;
        this.activePauseReasons.add('menu');
        this.screenState = 'menu';
      }),
      gameEventBus.on('game:pause-movement', ({ reason }) => {
        this.activePauseReasons.add(reason);
        if (reason === 'menu') this.screenState = 'menu';
      }),
      gameEventBus.on('game:resume-movement', ({ reason }) => {
        this.activePauseReasons.delete(reason);
        if (reason === 'menu' && this.screenState === 'menu') {
          this.screenState = 'playing';
        }
      })
    );
  }

  public create(): void {
    this.isShutDown = false;
    this.clearPreCreateListeners();

    this.inputController = new InputController(this);

    if (this.pendingStartCommand) {
      const cmd = this.pendingStartCommand;
      this.pendingStartCommand = null;
      this.applyStartCommand(cmd.kind, cmd.save);
    } else {
      this.screenState = 'menu';
      this.activePauseReasons.add('menu');
      const startArea = this.currentSave.currentArea;
      const startPos = this.currentSave.playerPosition;
      this.loadArea(startArea, {
        x: startPos.x,
        y: startPos.y,
        facing: AREAS[startArea].defaultSpawn.facing,
      });
    }

    this.bindBusEvents();
    this.bindDomPersistence();
    this.exposeDiagnosticSnapshot();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.updateCameraZoom, this);
    this.updateCameraZoom();

    gameEventBus.emit('world:ready', {
      area: this.currentAreaId,
      x: this.currentSave.playerPosition.x,
      y: this.currentSave.playerPosition.y,
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.handleShutdown());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.handleShutdown());
  }

  private clearPreCreateListeners(): void {
    for (const unsub of this.preCreateUnsubs) {
      unsub();
    }
    this.preCreateUnsubs = [];
  }

  private applyStartCommand(kind: 'start-new' | 'continue', save: SaveState): void {
    this.currentSave = cloneSave(save);
    this.screenState = 'playing';
    this.endingWorldPhase = 'idle';
    preloadAudioBuffers();
    this.loadArea(this.currentSave.currentArea, {
      x: this.currentSave.playerPosition.x,
      y: this.currentSave.playerPosition.y,
      facing: AREAS[this.currentSave.currentArea].defaultSpawn.facing,
    });
    if (kind === 'start-new') {
      this.activePauseReasons.clear();
    } else {
      this.activePauseReasons.delete('menu');
      this.activePauseReasons.delete('ending');
    }
    this.screenState = 'playing';
    this.syncPauseState();
    audioManager.playBgm(AREAS[this.currentSave.currentArea].musicKey);
    audioManager.playAmbience(this.getAmbienceForArea(this.currentSave.currentArea));
  }

  public update(time: number, delta: number): void {
    if (this.isShutDown || !this.player || !this.inputController) return;

    const movementPaused = this.activePauseReasons.size > 0;
    this.player.setPaused(movementPaused);
    this.inputController.setPaused(movementPaused);

    if (!movementPaused) {
      const vec = this.inputController.getMovementVector();
      const stepSurface: 'wood' | 'grass' | 'stone' =
        this.currentAreaId === 'bedroom'
          ? 'wood'
          : this.currentAreaId === 'lake'
            ? 'stone'
            : 'grass';
      this.player.applyMovement(vec.x, vec.y, stepSurface);
      this.companion?.follow(this.player, delta);

      const nearbyLetter = this.letterManager.findNearestWithinRadius(
        this.player.x,
        this.player.y,
        LETTER_PROXIMITY_RADIUS_PX
      );
      const interactPressed = this.inputController.consumeInteract();

      // Priority 1: Nearby letter
      if (nearbyLetter) {
        const letterId = nearbyLetter.def.id;
        const alreadyCollected = this.currentSave.collectedLetterIds.includes(letterId);
        const spotName = nearbyLetter.def.hiddenLabel;
        this.setNearbyTargetAndPrompt(
          {
            kind: 'letter',
            id: letterId,
            x: nearbyLetter.x,
            y: nearbyLetter.y,
          },
          spotName
            ? alreadyCollected
              ? `Press E to re-read ${spotName} (#${letterId})`
              : `Press E to check ${spotName}`
            : alreadyCollected
              ? `Press E to re-read Letter #${letterId}`
              : `Press E to read Letter #${letterId}`
        );

        if (interactPressed) {
          this.openLetter(letterId);
          if (this.activeDateId === 'lake_moon' && !this.isBoatTransitioning) {
      this.boatManager.syncRidersWithBob(this.player, this.companion);
    }

    this.player.updateDepth();
          this.syncPositionPersistence(time);
          return;
        }
      }

      // Priority 2: Birthday gift in Cherry Blossom Garden
      const giftNearby =
        !nearbyLetter &&
        this.currentAreaId === 'garden' &&
        this.currentGift !== null &&
        this.endingManager.isWithinRange(this.player.x, this.player.y);

      if (giftNearby && this.currentGift) {
        const collectedCount = this.currentSave.collectedLetterIds.length;
        const interactive = collectedCount >= TOTAL_LETTERS;
        this.setNearbyTargetAndPrompt(
          {
            kind: 'gift',
            x: this.currentGift.x,
            y: this.currentGift.y,
          },
          interactive
            ? 'Press E to open your birthday gift!'
            : 'Press E to inspect the gift'
        );

        if (interactPressed) {
          if (!interactive) {
            audioManager.playSfx('sfx_gate_locked');
            gameEventBus.emit('world:gate-locked', {
              targetArea: 'garden',
              requiredCount: TOTAL_LETTERS,
              currentCount: collectedCount,
              message: `Collect all ${TOTAL_LETTERS} letters to open your gift (${collectedCount}/${TOTAL_LETTERS}).`,
            });
          } else {
            this.triggerBirthdayGift();
          }
          if (this.activeDateId === 'lake_moon' && !this.isBoatTransitioning) {
      this.boatManager.syncRidersWithBob(this.player, this.companion);
    }

    this.player.updateDepth();
          this.syncPositionPersistence(time);
          return;
        }
      }

      // Priority 2.5: Post-game cute couple date spot
      const nearbyDate =
        !nearbyLetter && !giftNearby && this.player
          ? this.dateSpotManager.getNearbySpot(this.player.x, this.player.y)
          : null;

      if (nearbyDate) {
        const collectedCount = this.currentSave.collectedLetterIds.length;
        const unlocked = this.currentSave.endingCompleted;
        this.setNearbyTargetAndPrompt(
          { kind: 'gate', x: nearbyDate.x, y: nearbyDate.y },
          unlocked
            ? `Press E — ${nearbyDate.spot.title} ♥`
            : collectedCount >= TOTAL_LETTERS
              ? `${nearbyDate.spot.title} (open the gift in the Garden first)`
              : `${nearbyDate.spot.title} (unlocks after all 26 letters & gift)`
        );
        if (interactPressed) {
          if (unlocked) {
            this.activePauseReasons.add('dialog');
            this.syncPauseState();
            this.player.placeAt(nearbyDate.spot.boyPos.x, nearbyDate.spot.boyPos.y, nearbyDate.spot.boyPos.facing);
            this.ensureCompanion(false, true);
            if (this.companion) {
              this.companion.setPosition(nearbyDate.spot.girlPos.x, nearbyDate.spot.girlPos.y);
              this.companion.setFrame(
                nearbyDate.spot.girlPos.facing === 'left'
                  ? 3
                  : nearbyDate.spot.girlPos.facing === 'right'
                    ? 6
                    : nearbyDate.spot.girlPos.facing === 'up'
                      ? 9
                      : 0
              );
              this.companion.updateDepth();
            }
            if (this.isBoatTransitioning) return;
            this.activeDateId = nearbyDate.spot.id;
            const cam = this.cameras.main;
            cam.stopFollow();
            if (nearbyDate.spot.id === 'lake_moon') {
              this.isBoatTransitioning = true;
              const area = AREAS[this.currentAreaId];
              const vw = Math.max(1, this.scale.width);
              const vh = Math.max(1, this.scale.height);
              // Expand vertical bounds temporarily so the starry night sky + giant moon live inside the real Lake scene
              cam.setBounds(0, -180, area.widthPx, area.heightPx + 180);
              const dateZoom = Math.max(vw / 480, vh / 320);
              this.moonSkyLayer.show(this, BOAT_CENTER_WORLD.x);
              // Smoothly sail boat with both characters from west dock out to center of the upper lake!
              this.boatManager.sailToCenter(this, this.player, this.companion, () => {
                this.isBoatTransitioning = false;
                this.dateSpotManager.startDateHearts(
                  this,
                  this.player,
                  this.companion,
                  BOAT_CENTER_WORLD
                );
              });
              cam.pan(BOAT_CENTER_WORLD.x, 102, 2100, 'Sine.easeInOut');
              this.tweens.add({
                targets: cam,
                zoom: dateZoom,
                duration: 2100,
                ease: 'Sine.easeInOut',
              });
            } else {
              this.dateSpotManager.startDateHearts(this, this.player, this.companion);
              this.dateSceneEnhancer.showForDate(
                this,
                nearbyDate.spot.id,
                nearbyDate.x,
                nearbyDate.y
              );
              // Ensure boy & girl sit clearly INSIDE the layered garden bench!
              if (nearbyDate.spot.id === 'garden_bench') {
                this.player.setDepth(Math.round(nearbyDate.y));
                this.companion?.setDepth(Math.round(nearbyDate.y));
              }
              // Gently zoom closer & shift couple into upper screen so the compact bottom date bar never hides them
              cam.pan(nearbyDate.x, nearbyDate.y + 18, 520, 'Sine.easeInOut');
              this.tweens.add({
                targets: cam,
                zoom: cam.zoom * 1.15,
                duration: 560,
                ease: 'Sine.easeInOut',
              });
            }
            audioManager.playSfx('sfx_letter_collect');
            gameEventBus.emit('date:open', {
              dateId: nearbyDate.spot.id,
              title: nearbyDate.spot.title,
              area: nearbyDate.spot.area,
              message: nearbyDate.spot.message,
            });
          } else {
            audioManager.playSfx('sfx_gate_locked');
            gameEventBus.emit('world:gate-locked', {
              targetArea: nearbyDate.spot.area,
              requiredCount: TOTAL_LETTERS,
              currentCount: collectedCount,
              message:
                collectedCount >= TOTAL_LETTERS
                  ? `Open your birthday gift beneath the cherry blossom tree to unlock ${nearbyDate.spot.title}!`
                  : `Collect all ${TOTAL_LETTERS} letters and open your birthday gift to enjoy ${nearbyDate.spot.title} together!`,
            });
          }
          if (this.activeDateId === 'lake_moon' && !this.isBoatTransitioning) {
      this.boatManager.syncRidersWithBob(this.player, this.companion);
    }

    this.player.updateDepth();
          this.syncPositionPersistence(time);
          return;
        }
      }

      // Priority 3: Area gates (passages & locked warnings)
      const transitioned = this.processGates(
        time,
        interactPressed,
        nearbyLetter !== null || giftNearby || nearbyDate !== null
      );
      if (transitioned) {
        return;
      }

      // Priority 4: Cozy inspectable non-quest flavor props (Stardew / Undertale charm!)
      if (!nearbyLetter && !giftNearby && !nearbyDate && this.currentNearbyTarget === null) {
        const flavor = this.findNearbyFlavorSpot(this.player.x, this.player.y);
        if (flavor) {
          this.setNearbyTargetAndPrompt(
            { kind: 'gate', x: flavor.x, y: flavor.y },
            `Press E to inspect ${flavor.label}`
          );
          if (interactPressed) {
            audioManager.playSfx('sfx_ui_click');
            gameEventBus.emit('world:gate-locked', {
              targetArea: this.currentAreaId,
              requiredCount: 0,
              currentCount: 0,
              message: flavor.text,
            });
          }
        }
      }
    }

    if (this.activeDateId === 'lake_moon' && !this.isBoatTransitioning) {
      this.boatManager.syncRidersWithBob(this.player, this.companion);
    }

    this.player.updateDepth();
    this.treeOverlay.update(this.player.x, this.player.y, delta);
    this.wildlifeManager.update(this, this.player.x, this.player.y, delta);
    this.worldAtmosphere.update(delta);
    this.syncPositionPersistence(time);
  }

  private openLetter(letterId: number): void {
    this.activePauseReasons.add('letter');
    this.syncPauseState();

    const alreadyCollected = this.currentSave.collectedLetterIds.includes(letterId);
    if (!alreadyCollected) {
      const nextIds = new Set(this.currentSave.collectedLetterIds);
      nextIds.add(letterId);
      this.currentSave.collectedLetterIds = Array.from(nextIds).sort((a, b) => a - b);
      this.currentSave.unlockedAreas = getUnlockedAreasForCount(
        this.currentSave.collectedLetterIds.length
      );
      this.currentSave.journeyStarted = true;
      this.persistSaveState();

      this.letterManager.markCollected(letterId);
      this.refreshGates();
      this.syncCompanion();
    }

    // Map the world mail sprite position to exact browser viewport coordinates (zoom-aware!)
    let originX: number | undefined;
    let originY: number | undefined;
    const pos = this.letterManager.getLetterPosition(letterId);
    if (pos && this.game?.canvas && this.cameras?.main) {
      const rect = this.game.canvas.getBoundingClientRect();
      const view = this.cameras.main.worldView;
      if (rect.width > 0 && rect.height > 0 && view.width > 0 && view.height > 0) {
        originX = rect.left + ((pos.x - view.x) / view.width) * rect.width;
        originY = rect.top + ((pos.y - view.y) / view.height) * rect.height;
      }
    }

    this.letterManager.playOpenBurst(this, letterId);
    audioManager.playSfx('sfx_letter_collect');
    gameEventBus.emit('letter:open', {
      letterId,
      alreadyCollected,
      originX,
      originY,
    });
  }

  private triggerBirthdayGift(): void {
    const wasCompleted = this.currentSave.endingCompleted;
    this.activePauseReasons.add('ending');
    this.syncPauseState();
    if (this.companion) {
      this.companion.destroy();
      this.companion = null;
    }
    this.endingWorldPhase = 'animating';
    this.currentSave.endingCompleted = true;
    this.dateSpotManager.setUnlocked(true);
    this.persistSaveState();

    gameEventBus.emit('gift:triggered');
    this.endingManager.triggerGiftSequence(wasCompleted, () => {
      if (this.isShutDown) return;
      this.endingWorldPhase = 'heart-complete';
      this.screenState = 'ending';
      gameEventBus.emit('ending:ready');
    });
  }

  private processGates(
    time: number,
    interactPressed: boolean,
    hasNearbyLetter: boolean
  ): boolean {
    if (!this.player) return false;

    let nearbyLockedGate: GateRuntime | null = null;
    let nearbyUnlockedGate: GateRuntime | null = null;

    for (const gate of this.areaGates) {
      if (!gate.locked && time >= this.gateTransitionCooldownUntil) {
        if (this.physics.overlap(this.player, gate.transitionZone)) {
          this.transitionThroughGate(gate, time);
          return true;
        }
      }

      if (this.physics.overlap(this.player, gate.sensorZone)) {
        if (gate.locked) {
          nearbyLockedGate = gate;
        } else {
          nearbyUnlockedGate = gate;
        }
      }
    }

    if (nearbyLockedGate) {
      const gateId = nearbyLockedGate.definition.id;
      const shouldNotify =
        (!hasNearbyLetter && interactPressed) ||
        this.lastGateWarnId !== gateId ||
        time - this.lastGateWarnMs > 1600;

      if (shouldNotify) {
        this.lastGateWarnId = gateId;
        this.lastGateWarnMs = time;
        const currentCount = this.currentSave.collectedLetterIds.length;
        const requiredCount = nearbyLockedGate.definition.requiredCount;
        const targetArea = nearbyLockedGate.definition.targetArea;
        audioManager.playSfx('sfx_gate_locked');
        gameEventBus.emit('world:gate-locked', {
          targetArea,
          requiredCount,
          currentCount,
          message: formatGateLockedMessage(
            this.currentAreaId,
            targetArea,
            requiredCount,
            currentCount
          ),
        });
      }

      if (!hasNearbyLetter) {
        this.setNearbyTargetAndPrompt(
          {
            kind: 'gate',
            x: nearbyLockedGate.definition.x,
            y: nearbyLockedGate.definition.y,
          },
          `Locked (${this.currentSave.collectedLetterIds.length}/${nearbyLockedGate.definition.requiredCount})`
        );
      }
      return false;
    }

    this.lastGateWarnId = null;

    if (!hasNearbyLetter) {
      if (nearbyUnlockedGate) {
        this.setNearbyTargetAndPrompt(
          {
            kind: 'gate',
            x: nearbyUnlockedGate.definition.x,
            y: nearbyUnlockedGate.definition.y,
          },
          nearbyUnlockedGate.definition.label
        );
      } else {
        this.setNearbyTargetAndPrompt(null, '');
      }
    }

    return false;
  }

  private isAreaTransitioning = false;

  private findNearbyFlavorSpot(
    px: number,
    py: number
  ): { x: number; y: number; label: string; text: string } | null {
    const spots: Record<
      AreaId,
      Array<{ x: number; y: number; label: string; text: string }>
    > = {
      bedroom: [
        { x: 56, y: 60, label: 'Sleeping Cat Cushion', text: 'Soft and warm — looks like the coziest nap spot in the house.' },
        { x: 176, y: 32, label: 'Vinyl Record Player', text: 'A gentle love song is quietly waiting on the turntable.' },
        { x: 128, y: 12, label: 'Framed Photo', text: 'Still my favorite little memory hanging right on the wall.' },
      ],
      meadow: [
        { x: 40, y: 186, label: 'Little Cottage', text: 'Smoke curls softly from the chimney. Home sweet home!' },
        { x: 568, y: 180, label: 'Wooden Signpost', text: '"Eastward lies The Moonlight Lake — listen for the crickets."' },
        { x: 176, y: 280, label: 'Wooden Bench', text: 'Warm sunshine, gentle breeze, and endless flowers to admire.' },
      ],
      lake: [
        { x: 244, y: 152, label: 'Wooden Dock', text: 'The little oak rowboat bobs gently against the quiet dock.' },
        { x: 226, y: 180, label: 'Stone Lantern', text: 'Its warm glow reflects softly across the rippling lake water.' },
      ],
      garden: [
        { x: 288, y: 218, label: 'Sakura Arch', text: 'Pink petals drift gently through the archway above you.' },
        { x: 432, y: 200, label: 'Petal Fountain', text: 'Soft ripples dance around floating pink cherry blossoms.' },
        { x: 384, y: 248, label: 'Courtyard Bench', text: 'A quiet little bench overlooking the glowing sakura garden.' },
      ],
    };

    const list = spots[this.currentAreaId];
    for (const s of list) {
      if (Phaser.Math.Distance.Between(px, py, s.x, s.y) <= 26) {
        return s;
      }
    }
    return null;
  }

  private transitionThroughGate(gate: GateRuntime, time: number): void {
    if (this.isAreaTransitioning) return;
    this.isAreaTransitioning = true;
    this.gateTransitionCooldownUntil = time + 650;
    const fromArea = this.currentAreaId;
    const targetArea = gate.definition.targetArea;
    const spawn = AREAS[targetArea].entrySpawns[fromArea] ?? AREAS[targetArea].defaultSpawn;

    audioManager.playSfx('sfx_area_transition');
    this.activePauseReasons.add('dialog');
    this.syncPauseState();

    // Silky smooth cozy fade-to-twilight scene transition (zero harsh frame flashes!)
    const cam = this.cameras.main;
    cam.fadeOut(220, 26, 22, 43);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.isShutDown) return;
      this.loadArea(targetArea, {
        x: spawn.x,
        y: spawn.y,
        facing: spawn.facing,
      });
      audioManager.playBgm(AREAS[targetArea].musicKey);
      audioManager.playAmbience(this.getAmbienceForArea(targetArea));
      this.flushPositionSave();
      cam.fadeIn(280, 26, 22, 43);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.isAreaTransitioning = false;
        this.activePauseReasons.delete('dialog');
        this.syncPauseState();
      });
    });
  }

  private setNearbyTargetAndPrompt(
    target: { kind: InteractKind; id?: number; x: number; y: number } | null,
    label: string
  ): void {
    this.currentNearbyTarget = target;
    const key = target ? `${target.kind}:${target.id ?? ''}:${label}` : '';
    if (key === this.lastPromptKey) return;
    this.lastPromptKey = key;

    gameEventBus.emit('world:interact-prompt', {
      visible: target !== null,
      kind: target ? target.kind : null,
      label,
      targetId: target?.id,
    });
  }

  public refreshGates(): void {
    const count = this.currentSave.collectedLetterIds.length;
    this.currentSave.unlockedAreas = getUnlockedAreasForCount(count);
    this.areaBuilder.refreshGateStates(this.areaGates, this.currentGroundLayer, count);
  }

  private bindBusEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('game:start-new', (save) => {
        this.applyStartCommand('start-new', save);
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('game:continue', (save) => {
        this.applyStartCommand('continue', save);
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('game:return-menu', () => {
        this.flushPositionSave();
        this.activePauseReasons.add('menu');
        this.screenState = 'menu';
        this.syncPauseState();
        audioManager.stopBgm();
        audioManager.stopAmbience();
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('game:pause-movement', ({ reason }) => {
        this.activePauseReasons.add(reason);
        if (reason === 'menu') {
          this.screenState = 'menu';
        }
        this.syncPauseState();
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('game:resume-movement', ({ reason }) => {
        this.activePauseReasons.delete(reason);
        if (reason === 'menu' && this.screenState === 'menu') {
          this.screenState = 'playing';
        }
        this.syncPauseState();
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('ending:revisit', () => {
        this.activePauseReasons.delete('ending');
        this.screenState = 'playing';
        this.endingWorldPhase = 'idle';
        this.syncPauseState();
        this.ensureCompanion(true);
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('date:action', ({ dateId, actionId }) => {
        const origin = dateId === 'lake_moon' ? this.boatManager.getPosition() : undefined;
        if (dateId === 'lake_moon') {
          if (actionId === 'make_wish') {
            this.moonSkyLayer.playShootingStars(this, BOAT_CENTER_WORLD.x);
          } else if (actionId === 'release_lantern') {
            this.boatManager.releaseFloatingLantern(this);
          } else if (actionId === 'hold_hands') {
            this.boatManager.rockBoat(this);
          }
        } else if (dateId === 'bedroom_tea' && actionId === 'play_music') {
          this.dateSceneEnhancer.playMusicNotes(this, 128, 88);
        } else if (dateId === 'meadow_picnic') {
          if (actionId === 'share_cupcake' || actionId === 'butterflies') {
            this.wildlifeManager.gatherBirdsNear(this, 312, 264);
          } else if (actionId === 'blow_dandelions') {
            this.dateSceneEnhancer.playDandelions(this, 312, 264);
          }
        } else if (dateId === 'garden_bench' && actionId === 'light_lanterns') {
          this.dateSceneEnhancer.playLightLanterns(this, 192, 248);
        }
        this.dateSpotManager.playDateAction(this, actionId, this.player, this.companion, origin);
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('date:close', () => {
        const wasMoonDate = this.activeDateId === 'lake_moon';
        this.activeDateId = null;
        this.dateSpotManager.stopDateHearts();
        this.dateSceneEnhancer.fadeOutAndDestroy(this);
        this.player?.setScale(1, 1);
        this.companion?.setScale(1, 1);

        if (wasMoonDate) {
          this.isBoatTransitioning = true;
          this.moonSkyLayer.fadeOutAndDestroy(this);
          this.boatManager.sailBackToDock(this, this.player, this.companion, () => {
            this.isBoatTransitioning = false;
            if (this.player) {
              this.player.placeAt(BOAT_SHORE_EXIT_WORLD.x, BOAT_SHORE_EXIT_WORLD.y, 'right');
              this.player.setDepth(this.player.y);
            }
            if (this.companion && this.player) {
              this.companion.resetBehind(this.player);
            }
            this.activePauseReasons.delete('dialog');
            this.syncPauseState();
            this.updateCameraZoom();
            if (this.player) {
              this.cameras.main.startFollow(this.player, true, 1, 1);
            }
          });
          this.cameras.main.pan(BOAT_SHORE_EXIT_WORLD.x, BOAT_SHORE_EXIT_WORLD.y, 1850, 'Sine.easeInOut');
          return;
        }

        this.activePauseReasons.delete('dialog');
        this.syncPauseState();
        this.updateCameraZoom();
        if (this.player) {
          this.cameras.main.startFollow(this.player, true, 1, 1);
        }
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('debug:teleport-area', (areaId) => {
        const spawn = AREAS[areaId].defaultSpawn;
        audioManager.playSfx('sfx_area_transition');
        this.loadArea(areaId, {
          x: spawn.x,
          y: spawn.y,
          facing: spawn.facing,
        });
        audioManager.playBgm(AREAS[areaId].musicKey);
        audioManager.playAmbience(this.getAmbienceForArea(areaId));
        this.flushPositionSave();
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('debug:set-save', (save) => {
        this.currentSave = cloneSave(save);
        this.persistSaveState();
        this.refreshGates();
        for (const id of this.currentSave.collectedLetterIds) {
          this.letterManager.markCollected(id);
        }
        this.syncCompanion();
        this.worldAtmosphere.syncActors(this, this.player, this.companion);
      })
    );

    this.unsubscribers.push(
      gameEventBus.on('debug:trigger-ending', () => {
        const allIds = Array.from({ length: TOTAL_LETTERS }, (_, i) => i + 1);
        this.currentSave.collectedLetterIds = allIds;
        this.currentSave.unlockedAreas = getUnlockedAreasForCount(TOTAL_LETTERS);
        this.currentSave.endingCompleted = true;
        this.currentSave.journeyStarted = true;
        this.persistSaveState();
        if (this.currentAreaId !== 'garden') {
          this.loadArea('garden', { x: 288, y: 176, facing: 'up' });
          audioManager.playBgm(AREAS.garden.musicKey);
        }
        this.triggerBirthdayGift();
      })
    );
  }

  private bindDomPersistence(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', this.onPageHide);
    }
  }

  private syncPauseState(): void {
    const paused = this.activePauseReasons.size > 0;
    this.player?.setPaused(paused);
    this.inputController?.setPaused(paused);
  }

  public loadArea(
    areaId: AreaId,
    spawnOverride?: { x: number; y: number; facing?: FacingDirection }
  ): void {
    this.cleanupArea();

    this.currentAreaId = areaId;
    const area = AREAS[areaId];
    const collectedSet = new Set(this.currentSave.collectedLetterIds);
    const collectedCount = collectedSet.size;
    this.currentSave.unlockedAreas = getUnlockedAreasForCount(collectedCount);

    this.physics.world.setBounds(0, 0, area.widthPx, area.heightPx);
    this.cameras.main.setBounds(0, 0, area.widthPx, area.heightPx);
    this.cameras.main.setRoundPixels(true);
    this.updateCameraZoom();

    const { result, mapDef } = this.areaBuilder.buildArea(
      this,
      areaId,
      collectedCount,
      this.currentSave.endingCompleted
    );
    this.ambientEffects.buildForArea(this, areaId, mapDef);
    this.worldPropsManager.buildForArea(this, areaId);
    this.treeOverlay.buildForArea(this, areaId);
    this.wildlifeManager.buildForArea(this, areaId, mapDef);
    this.dateSpotManager.spawnForArea(
      this,
      areaId,
      this.currentSave.endingCompleted
    );
    if (areaId === 'lake') {
      this.boatManager.spawn(this);
    } else if (areaId === 'meadow') {
      this.dateSceneEnhancer.spawnDecorativeBench(this, 176, 280);
      this.dateSceneEnhancer.spawnDecorativeBench(this, 432, 264);
    } else if (areaId === 'garden') {
      this.dateSceneEnhancer.spawnGardenBench(this, 192, 248);
      this.dateSceneEnhancer.spawnDecorativeBench(this, 384, 248);
    }
    this.letterManager.spawnForArea(this, areaId, collectedSet);
    this.endingManager.attach(
      this,
      result.gift,
      this.currentSave.endingCompleted,
      this.currentSave.endingCompleted
    );

    this.currentTilemap = result.tilemap;
    this.currentGroundLayer = result.groundLayer;
    this.collisionLayers = result.collisionLayers;
    this.areaStaticGroups = result.staticGroups;
    this.areaObjects = result.objects;
    this.areaGates = result.gates;
    this.currentGift = result.gift;

    const requested = spawnOverride ?? {
      x: area.defaultSpawn.x,
      y: area.defaultSpawn.y,
      facing: area.defaultSpawn.facing,
    };
    const clamped = clampPositionToArea(areaId, requested.x, requested.y);
    const safePos = this.resolveSafeSpawn(areaId, clamped.x, clamped.y);
    const facing = requested.facing ?? area.defaultSpawn.facing;

    if (!this.player) {
      this.player = new Player(this, safePos.x, safePos.y, facing);
    } else {
      this.player.placeAt(safePos.x, safePos.y, facing);
    }

    for (const layer of this.collisionLayers) {
      const collider = this.physics.add.collider(this.player, layer);
      this.areaColliders.push(collider);
    }
    for (const group of this.areaStaticGroups) {
      const collider = this.physics.add.collider(this.player, group);
      this.areaColliders.push(collider);
    }
    for (const gate of this.areaGates) {
      const collider = this.physics.add.collider(this.player, gate.solidCollider);
      this.areaColliders.push(collider);
    }

    this.cameras.main.startFollow(this.player, true, 1, 1);
    this.syncPauseState();
    this.syncCompanion();
    this.worldAtmosphere.buildForArea(
      this,
      areaId,
      mapDef,
      this.player,
      this.companion
    );
    this.setNearbyTargetAndPrompt(null, '');
    this.lastGateWarnId = null;

    this.currentSave.currentArea = areaId;
    this.currentSave.playerPosition = { x: safePos.x, y: safePos.y };

    gameEventBus.emit('world:area-changed', {
      area: areaId,
      areaName: area.name,
      unlockedAreas: [...this.currentSave.unlockedAreas],
    });
  }

  private resolveSafeSpawn(areaId: AreaId, x: number, y: number): { x: number; y: number } {
    const samplePoints = [
      { sx: x, sy: y },
      { sx: x - 4, sy: y + 2 },
      { sx: x + 4, sy: y + 2 },
      { sx: x - 4, sy: y + 7 },
      { sx: x + 4, sy: y + 7 },
    ];
    for (const layer of this.collisionLayers) {
      for (const pt of samplePoints) {
        const tile = layer.getTileAtWorldXY(pt.sx, pt.sy);
        if (tile && tile.collides) {
          return { ...AREAS[areaId].defaultSpawn };
        }
      }
    }
    return { x, y };
  }

  private syncPositionPersistence(time: number): void {
    if (!this.player) return;

    const moving = this.player.moving;
    const x = Math.round(this.player.x * 100) / 100;
    const y = Math.round(this.player.y * 100) / 100;

    this.currentSave.playerPosition = { x, y };
    this.currentSave.currentArea = this.currentAreaId;

    if (moving) {
      gameEventBus.emit('world:player-position', {
        area: this.currentAreaId,
        x,
        y,
        moving: true,
      });

      if (
        this.currentSave.journeyStarted &&
        time - this.lastPositionSaveMs >= this.positionSaveIntervalMs
      ) {
        this.lastPositionSaveMs = time;
        this.persistSaveState();
      }
    } else if (this.wasMoving) {
      gameEventBus.emit('world:player-position', {
        area: this.currentAreaId,
        x,
        y,
        moving: false,
      });
      this.flushPositionSave();
    }

    this.wasMoving = moving;
  }

  private persistSaveState(): void {
    this.currentSave.audio = audioManager.getConfig();
    saveGameState(this.currentSave);
  }

  private flushPositionSave(): void {
    if (!this.currentSave.journeyStarted || this.screenState === 'menu') return;
    if (this.player) {
      this.currentSave.playerPosition = {
        x: Math.round(this.player.x * 100) / 100,
        y: Math.round(this.player.y * 100) / 100,
      };
    }
    this.currentSave.currentArea = this.currentAreaId;
    this.persistSaveState();
  }

  public cleanupArea(): void {
    this.ambientEffects.destroy();
    this.worldPropsManager.destroy();
    this.treeOverlay.destroy();
    this.wildlifeManager.destroy();
    this.dateSpotManager.destroy();
    this.dateSceneEnhancer.destroy();
    this.boatManager.destroy();
    this.moonSkyLayer.destroy();
    this.activeDateId = null;
    this.isBoatTransitioning = false;
    this.worldAtmosphere.destroy(this);
    this.letterManager.destroy();
    this.endingManager.destroy();

    if (this.companion) {
      try {
        this.companion.destroy();
      } catch {
        // Ignore companion cleanup errors.
      }
      this.companion = null;
    }

    for (const emitter of this.areaEmitters) {
      try {
        emitter.stop();
        emitter.destroy();
      } catch {
        // Ignore already-destroyed emitters.
      }
    }
    this.areaEmitters = [];

    for (const tween of this.areaTweens) {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Ignore tween cleanup errors.
      }
    }
    this.areaTweens = [];

    for (const timer of this.areaTimers) {
      try {
        timer.remove(false);
      } catch {
        // Ignore timer cleanup errors.
      }
    }
    this.areaTimers = [];

    for (const collider of this.areaColliders) {
      try {
        collider.destroy();
      } catch {
        // Ignore collider cleanup errors.
      }
    }
    this.areaColliders = [];

    for (const group of this.areaStaticGroups) {
      try {
        group.clear(true, true);
        group.destroy(true);
      } catch {
        // Ignore group cleanup errors.
      }
    }
    this.areaStaticGroups = [];

    for (const obj of this.areaObjects) {
      try {
        obj.destroy();
      } catch {
        // Ignore object cleanup errors.
      }
    }
    this.areaObjects = [];
    this.areaGates = [];
    this.currentGift = null;
    this.collisionLayers = [];
    this.currentGroundLayer = null;

    if (this.currentTilemap) {
      try {
        this.currentTilemap.destroy();
      } catch {
        // Ignore tilemap cleanup errors.
      }
      this.currentTilemap = null;
    }
  }

  private handleShutdown(): void {
    if (this.isShutDown) return;
    this.isShutDown = true;

    this.clearPreCreateListeners();
    this.flushPositionSave();
    this.cleanupArea();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.onPageHide);
    }

    this.scale.off(Phaser.Scale.Events.RESIZE, this.updateCameraZoom, this);

    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    if (this.inputController) {
      this.inputController.destroy();
      this.inputController = null;
    }

    if (this.player) {
      this.player.destroy();
      this.player = null;
    }

    if (this.companion) {
      this.companion.destroy();
      this.companion = null;
    }
  }

  private readonly updateCameraZoom = (): void => {
    const cam = this.cameras?.main;
    if (!cam) return;
    const area = AREAS[this.currentAreaId];
    const vw = Math.max(1, this.scale.width);
    const vh = Math.max(1, this.scale.height);

    // Cozy pixel-art zoom matched to viewport, never extending beyond map bounds
    // (zero blue bars, zero CSS cropping, camera stops cleanly at every wall/corner!)
    const baseZoom = Math.max(vw / GAME_WIDTH, vh / GAME_HEIGHT);
    const minZoomX = vw / area.widthPx;
    const minZoomY = vh / area.heightPx;
    cam.setZoom(Math.max(baseZoom, minZoomX, minZoomY));
    cam.setBounds(0, 0, area.widthPx, area.heightPx);
  };

  private ensureCompanion(fromEndingHandoff = false, forceForDate = false): void {
    if (!this.player || (!this.currentSave.endingCompleted && !forceForDate)) return;
    if (this.endingWorldPhase === 'animating') return;

    const handoffPos = fromEndingHandoff ? this.endingManager.getGirlfriendPosition() : null;
    this.endingManager.hideGirlfriend();

    if (!this.companion) {
      const startX = handoffPos ? handoffPos.x : this.player.x;
      const startY = handoffPos ? handoffPos.y : this.player.y;
      this.companion = new Companion(this, startX, startY, this.player.facing);
    }

    if (!handoffPos) {
      this.companion.resetBehind(this.player);
    } else {
      this.companion.setPosition(handoffPos.x, handoffPos.y);
      this.companion.updateDepth();
    }
    this.worldAtmosphere.syncActors(this, this.player, this.companion);
  }

  private getAmbienceForArea(areaId: AreaId): 'amb_meadow' | 'amb_lake' | 'amb_garden' | null {
    if (areaId === 'meadow') return 'amb_meadow';
    if (areaId === 'lake') return 'amb_lake';
    if (areaId === 'garden') return 'amb_garden';
    return null;
  }

  private syncCompanion(): void {
    this.dateSpotManager.setUnlocked(this.currentSave.endingCompleted);
    if (this.currentSave.endingCompleted && this.endingWorldPhase !== 'animating') {
      this.ensureCompanion(false);
    } else if (this.companion) {
      this.companion.destroy();
      this.companion = null;
    }
  }

  private exposeDiagnosticSnapshot(): void {
    if (typeof window === 'undefined') return;
    Object.defineProperty(window, '__ALWCY_STATE__', {
      configurable: true,
      enumerable: true,
      get: () => this.buildDiagnosticSnapshot(),
    });
  }

  private buildDiagnosticSnapshot(): DiagnosticSnapshot {
    const area = AREAS[this.currentAreaId];
    const cam = this.cameras?.main;
    const collectedIds = [...this.currentSave.collectedLetterIds];

    const gates =
      this.areaGates.length > 0
        ? this.areaGates.map((gate) => ({
            id: gate.definition.id,
            targetArea: gate.definition.targetArea,
            x: gate.definition.x,
            y: gate.definition.y,
            locked: gate.locked,
            requiredCount: gate.definition.requiredCount,
          }))
        : AREA_GATES[this.currentAreaId].map((gate) => ({
            id: gate.id,
            targetArea: gate.targetArea,
            x: gate.x,
            y: gate.y,
            locked: collectedIds.length < gate.requiredCount,
            requiredCount: gate.requiredCount,
          }));

    const areaLetters = this.letterManager
      .getDiagnosticLetters()
      .map((letter) => Object.freeze(letter));

    const audio = audioManager.getStatus();

    const snapshot: DiagnosticSnapshot = {
      screen: this.screenState,
      endingWorldPhase: this.endingWorldPhase,
      area: this.currentAreaId,
      areaBounds: {
        width: area.widthPx,
        height: area.heightPx,
      },
      player: {
        x: this.player ? Math.round(this.player.x * 100) / 100 : area.defaultSpawn.x,
        y: this.player ? Math.round(this.player.y * 100) / 100 : area.defaultSpawn.y,
        facing: this.player ? this.player.facing : area.defaultSpawn.facing,
        moving: this.player ? this.player.moving : false,
        movementPaused: this.activePauseReasons.size > 0,
      },
      camera: {
        scrollX: cam ? Math.round(cam.scrollX * 100) / 100 : 0,
        scrollY: cam ? Math.round(cam.scrollY * 100) / 100 : 0,
        width: cam ? cam.width : GAME_WIDTH,
        height: cam ? cam.height : GAME_HEIGHT,
      },
      collectedCount: collectedIds.length,
      collectedLetterIds: collectedIds,
      unlockedAreas: [...this.currentSave.unlockedAreas],
      nearbyTarget: this.currentNearbyTarget
        ? Object.freeze({ ...this.currentNearbyTarget })
        : null,
      areaLetters,
      areaGates: gates.map((g) => Object.freeze(g)),
      giftPosition: this.currentGift
        ? Object.freeze({
            x: this.currentGift.x,
            y: this.currentGift.y,
            interactive: collectedIds.length >= TOTAL_LETTERS,
          })
        : null,
      audio: Object.freeze({
        unlocked: audio.unlocked,
        muted: audio.muted,
        volume: audio.volume,
        currentTrack: audio.currentTrack,
      }),
      activeEmittersCount:
        this.ambientEffects.getActiveEmitterCount() + this.areaEmitters.length,
    };

    Object.freeze(snapshot.areaBounds);
    Object.freeze(snapshot.player);
    Object.freeze(snapshot.camera);
    Object.freeze(snapshot.collectedLetterIds);
    Object.freeze(snapshot.unlockedAreas);
    Object.freeze(snapshot.areaLetters);
    Object.freeze(snapshot.areaGates);
    return Object.freeze(snapshot);
  }
}
