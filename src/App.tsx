import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioManager } from './audio/AudioManager.ts';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { DateMomentPopup, type DateMomentState } from './components/DateMomentPopup.tsx';
import { EndingSequence } from './components/EndingSequence.tsx';
import { GateBanner } from './components/GateBanner.tsx';
import { HudOverlay } from './components/HudOverlay.tsx';
import type { InteractPromptState } from './components/HudOverlay.tsx';
import { IntroModal } from './components/IntroModal.tsx';
import { LetterPopup } from './components/LetterPopup.tsx';
import { MainMenu } from './components/MainMenu.tsx';
import { MemoryJournal } from './components/MemoryJournal.tsx';
import { MobileControls } from './components/MobileControls.tsx';
import { OrientationHint } from './components/OrientationHint.tsx';
import { PhaserCanvas } from './components/PhaserCanvas.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { TestingPanel } from './components/TestingPanel.tsx';
import { AREAS, TOTAL_LETTERS, getUnlockedAreasForCount } from './shared/areas.ts';
import { gameEventBus } from './shared/events.ts';
import {
  createNewSaveState,
  hasValidSave,
  loadAudioConfig,
  loadSaveState,
  resetSaveState,
  saveGameState,
} from './shared/saveSystem.ts';
import type { AreaId, AudioConfig, SaveState } from './shared/types.ts';

type ScreenMode = 'menu' | 'playing' | 'ending';

interface ActiveLetterState {
  letterId: number;
  alreadyCollected: boolean;
  originX?: number;
  originY?: number;
}

function detectTouchOrMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const hasTouch =
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const narrowViewport = window.innerWidth < 900;
  return coarsePointer || hasTouch || narrowViewport;
}

function detectPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function App() {
  const initialSave = useMemo(() => loadSaveState(), []);

  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [hasSave, setHasSave] = useState<boolean>(() => hasValidSave());
  const [audioConfig, setAudioConfig] = useState<AudioConfig>(() => loadAudioConfig());

  const [collectedLetterIds, setCollectedLetterIds] = useState<number[]>(() =>
    initialSave?.journeyStarted ? [...initialSave.collectedLetterIds] : []
  );
  const [currentArea, setCurrentArea] = useState<AreaId>(() =>
    initialSave?.journeyStarted ? initialSave.currentArea : 'bedroom'
  );
  const [areaName, setAreaName] = useState<string>(() =>
    AREAS[initialSave?.journeyStarted ? initialSave.currentArea : 'bedroom'].name
  );

  const [activeLetter, setActiveLetter] = useState<ActiveLetterState | null>(null);
  const [activeDate, setActiveDate] = useState<DateMomentState | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [endingCompleted, setEndingCompleted] = useState<boolean>(() =>
    Boolean(initialSave?.endingCompleted)
  );
  const [testingMode, setTestingMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('test') === '1';
  });

  const [interactPrompt, setInteractPrompt] = useState<InteractPromptState>({
    visible: false,
    kind: null,
    label: '',
  });
  const [gateMessage, setGateMessage] = useState<string | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    detectTouchOrMobileViewport()
  );
  const [isPortrait, setIsPortrait] = useState<boolean>(() => detectPortraitViewport());
  const [orientationDismissed, setOrientationDismissed] = useState(false);

  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;

  const worldReadyRef = useRef(false);
  const pendingWorldCommandRef = useRef<{
    type: 'game:start-new' | 'game:continue';
    save: SaveState;
  } | null>(null);
  const dialogPausedRef = useRef(false);
  const gateBannerTimerRef = useRef<number | null>(null);

  // Apply stored audio preferences on boot WITHOUT unlocking AudioContext.
  useEffect(() => {
    audioManager.applyConfig(audioConfig, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Unlock Web Audio strictly on the first genuine user gesture.
  useEffect(() => {
    const handleFirstGesture = () => {
      audioManager.unlock();
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      window.removeEventListener('touchstart', handleFirstGesture, true);
    };

    window.addEventListener('pointerdown', handleFirstGesture, {
      passive: true,
      capture: true,
    });
    window.addEventListener('keydown', handleFirstGesture, {
      passive: true,
      capture: true,
    });
    window.addEventListener('touchstart', handleFirstGesture, {
      passive: true,
      capture: true,
    });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      window.removeEventListener('touchstart', handleFirstGesture, true);
    };
  }, []);

  // Track responsive viewport & orientation changes.
  useEffect(() => {
    const updateViewport = () => {
      setIsMobileViewport(detectTouchOrMobileViewport());
      setIsPortrait(detectPortraitViewport());
    };

    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  const clearGateBanner = useCallback(() => {
    if (gateBannerTimerRef.current !== null) {
      window.clearTimeout(gateBannerTimerRef.current);
      gateBannerTimerRef.current = null;
    }
    setGateMessage(null);
  }, []);

  // Subscribe to Phaser -> React typed GameEventBus events.
  useEffect(() => {
    // Ensure WorldScene enters menu pause on boot if it is already listening.
    if (screenRef.current === 'menu') {
      gameEventBus.emit('game:pause-movement', { reason: 'menu' });
    }

    const unsubReady = gameEventBus.on('world:ready', () => {
      const wasAlreadyReady = worldReadyRef.current;
      worldReadyRef.current = true;
      const pending = pendingWorldCommandRef.current;
      if (pending) {
        pendingWorldCommandRef.current = null;
        if (pending.type === 'game:start-new') {
          gameEventBus.emit('game:start-new', pending.save);
        } else {
          gameEventBus.emit('game:continue', pending.save);
        }
        return;
      }

      if (!wasAlreadyReady && screenRef.current === 'menu') {
        gameEventBus.emit('game:pause-movement', { reason: 'menu' });
      }
    });

    const unsubArea = gameEventBus.on('world:area-changed', (payload) => {
      setCurrentArea(payload.area);
      setAreaName(payload.areaName);
      clearGateBanner();
    });

    const unsubPrompt = gameEventBus.on('world:interact-prompt', (payload) => {
      setInteractPrompt({
        visible: payload.visible,
        kind: payload.kind,
        label: payload.label,
        targetId: payload.targetId,
      });
    });

    const unsubGate = gameEventBus.on('world:gate-locked', (payload) => {
      setGateMessage(payload.message);
      if (gateBannerTimerRef.current !== null) {
        window.clearTimeout(gateBannerTimerRef.current);
      }
      gateBannerTimerRef.current = window.setTimeout(() => {
        gateBannerTimerRef.current = null;
        setGateMessage(null);
      }, 3500);
    });

    const unsubLetter = gameEventBus.on('letter:open', (payload) => {
      clearGateBanner();
      setActiveLetter({
        letterId: payload.letterId,
        alreadyCollected: payload.alreadyCollected,
        originX: payload.originX,
        originY: payload.originY,
      });
      setCollectedLetterIds((prev) => {
        if (prev.includes(payload.letterId)) {
          return prev;
        }
        return [...prev, payload.letterId].sort((a, b) => a - b);
      });
    });

    const unsubGiftTriggered = gameEventBus.on('gift:triggered', () => {
      clearGateBanner();
      setInteractPrompt({ visible: false, kind: null, label: '' });
    });

    const unsubEndingReady = gameEventBus.on('ending:ready', () => {
      clearGateBanner();
      setActiveLetter(null);
      setActiveDate(null);
      setSettingsOpen(false);
      setConfirmOpen(false);
      setInteractPrompt({ visible: false, kind: null, label: '' });
      setEndingCompleted(true);
      screenRef.current = 'ending';
      setScreen('ending');
    });

    const unsubDateOpen = gameEventBus.on('date:open', (payload) => {
      clearGateBanner();
      setActiveDate({
        dateId: payload.dateId,
        title: payload.title,
        message: payload.message,
      });
    });

    return () => {
      unsubReady();
      unsubArea();
      unsubPrompt();
      unsubGate();
      unsubLetter();
      unsubGiftTriggered();
      unsubEndingReady();
      unsubDateOpen();
      if (gateBannerTimerRef.current !== null) {
        window.clearTimeout(gateBannerTimerRef.current);
        gateBannerTimerRef.current = null;
      }
    };
  }, [clearGateBanner]);

  // Synchronize 'dialog' pause reason cleanly for SettingsModal / ConfirmDialog / MemoryJournal / IntroModal.
  useEffect(() => {
    const shouldPause = screen === 'playing' && (settingsOpen || confirmOpen || journalOpen || introOpen);
    if (shouldPause && !dialogPausedRef.current) {
      dialogPausedRef.current = true;
      gameEventBus.emit('game:pause-movement', { reason: 'dialog' });
    } else if (!shouldPause && dialogPausedRef.current) {
      dialogPausedRef.current = false;
      gameEventBus.emit('game:resume-movement', { reason: 'dialog' });
    }
  }, [confirmOpen, introOpen, journalOpen, screen, settingsOpen]);

  const dispatchStartOrContinue = useCallback(
    (type: 'game:start-new' | 'game:continue', save: SaveState) => {
      if (worldReadyRef.current) {
        if (type === 'game:start-new') {
          gameEventBus.emit('game:start-new', save);
        } else {
          gameEventBus.emit('game:continue', save);
        }
      } else {
        pendingWorldCommandRef.current = { type, save };
      }
    },
    []
  );

  const handleStartAdventure = useCallback(() => {
    audioManager.unlock();
    const fresh = createNewSaveState(audioManager.getConfig());
    const saved = saveGameState(fresh);

    clearGateBanner();
    setActiveLetter(null);
    setSettingsOpen(false);
    setConfirmOpen(false);
    setInteractPrompt({ visible: false, kind: null, label: '' });
    setCollectedLetterIds([]);
    setEndingCompleted(false);
    setCurrentArea('bedroom');
    setAreaName(AREAS.bedroom.name);
    setHasSave(true);
    setIntroOpen(true);
    screenRef.current = 'playing';
    setScreen('playing');

    dispatchStartOrContinue('game:start-new', saved);
  }, [clearGateBanner, dispatchStartOrContinue]);

  const handleContinueJourney = useCallback(() => {
    audioManager.unlock();
    const loaded = loadSaveState();
    if (!loaded || !loaded.journeyStarted) {
      handleStartAdventure();
      return;
    }

    clearGateBanner();
    setActiveLetter(null);
    setSettingsOpen(false);
    setConfirmOpen(false);
    setInteractPrompt({ visible: false, kind: null, label: '' });
    setCollectedLetterIds([...loaded.collectedLetterIds]);
    setEndingCompleted(Boolean(loaded.endingCompleted));
    setCurrentArea(loaded.currentArea);
    setAreaName(AREAS[loaded.currentArea].name);
    setAudioConfig(loaded.audio);
    audioManager.applyConfig(loaded.audio, false);
    setHasSave(true);
    setIntroOpen(true);
    screenRef.current = 'playing';
    setScreen('playing');

    dispatchStartOrContinue('game:continue', loaded);
  }, [clearGateBanner, dispatchStartOrContinue, handleStartAdventure]);

  const handleCloseLetter = useCallback(() => {
    setActiveLetter(null);
    gameEventBus.emit('game:resume-movement', { reason: 'letter' });
  }, []);

  const handleConfirmStartOver = useCallback(() => {
    const reset = resetSaveState();
    clearGateBanner();
    setConfirmOpen(false);
    setActiveLetter(null);
    setInteractPrompt({ visible: false, kind: null, label: '' });
    setCollectedLetterIds([]);
    setEndingCompleted(false);
    setCurrentArea('bedroom');
    setAreaName(AREAS.bedroom.name);
    setHasSave(true);
    setIntroOpen(true);
    screenRef.current = 'playing';
    setScreen('playing');

    dispatchStartOrContinue('game:start-new', reset);
  }, [clearGateBanner, dispatchStartOrContinue]);

  const handleCancelStartOver = useCallback(() => {
    setConfirmOpen(false);
  }, []);

  const handleEndingRevisit = useCallback(() => {
    clearGateBanner();
    setActiveLetter(null);
    setSettingsOpen(false);
    setConfirmOpen(false);
    screenRef.current = 'playing';
    setScreen('playing');
    gameEventBus.emit('ending:revisit');
  }, [clearGateBanner]);

  const handleAudioChange = useCallback((nextConfig: AudioConfig) => {
    setAudioConfig(nextConfig);
  }, []);

  // Testing Mode hotkeys (F9 or Ctrl+Shift+T) + Escape priority
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'F9' ||
        (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 't')
      ) {
        event.preventDefault();
        setTestingMode((prev) => !prev);
        return;
      }

      if (event.key !== 'Escape') return;

      if (confirmOpen) {
        event.preventDefault();
        event.stopPropagation();
        audioManager.unlock();
        audioManager.playSfx('sfx_ui_click');
        setConfirmOpen(false);
        return;
      }

      if (settingsOpen) {
        event.preventDefault();
        event.stopPropagation();
        audioManager.unlock();
        audioManager.playSfx('sfx_ui_click');
        setSettingsOpen(false);
        return;
      }

      if (journalOpen) {
        event.preventDefault();
        event.stopPropagation();
        audioManager.unlock();
        audioManager.playSfx('sfx_ui_click');
        setJournalOpen(false);
        return;
      }

      if (activeDate !== null) {
        event.preventDefault();
        event.stopPropagation();
        audioManager.unlock();
        audioManager.playSfx('sfx_ui_click');
        setActiveDate(null);
        gameEventBus.emit('date:close');
        return;
      }

      if (activeLetter !== null) {
        event.preventDefault();
        event.stopPropagation();
        audioManager.unlock();
        audioManager.playSfx('sfx_ui_click');
        handleCloseLetter();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [activeDate, activeLetter, confirmOpen, handleCloseLetter, journalOpen, settingsOpen]);

  const handleDebugTeleport = useCallback((areaId: AreaId) => {
    setActiveLetter(null);
    setJournalOpen(false);
    setSettingsOpen(false);
    setConfirmOpen(false);
    if (screenRef.current !== 'playing') {
      screenRef.current = 'playing';
      setScreen('playing');
      gameEventBus.emit('game:resume-movement', { reason: 'menu' });
      gameEventBus.emit('game:resume-movement', { reason: 'ending' });
    }
    gameEventBus.emit('debug:teleport-area', areaId);
  }, []);

  const applyDebugSave = useCallback((nextIds: number[], nextEnding: boolean) => {
    const base = loadSaveState() ?? createNewSaveState(audioManager.getConfig());
    const nextSave: SaveState = {
      ...base,
      journeyStarted: true,
      collectedLetterIds: nextIds,
      unlockedAreas: getUnlockedAreasForCount(nextIds.length),
      currentArea,
      endingCompleted: nextEnding,
      updatedAt: Date.now(),
    };
    saveGameState(nextSave);
    setCollectedLetterIds(nextIds);
    setEndingCompleted(nextEnding);
    setHasSave(true);
    gameEventBus.emit('debug:set-save', nextSave);
  }, [currentArea]);

  const handleDebugUnlockNextGate = useCallback(() => {
    const count = collectedLetterIds.length;
    const target = count < 6 ? 6 : count < 13 ? 13 : count < 20 ? 20 : TOTAL_LETTERS;
    const nextIds = Array.from({ length: target }, (_, i) => i + 1);
    applyDebugSave(nextIds, endingCompleted);
  }, [applyDebugSave, collectedLetterIds.length, endingCompleted]);

  const handleDebugCollectAll = useCallback(() => {
    const nextIds = Array.from({ length: TOTAL_LETTERS }, (_, i) => i + 1);
    applyDebugSave(nextIds, endingCompleted);
  }, [applyDebugSave, endingCompleted]);

  const handleDebugToggleCompanion = useCallback(() => {
    applyDebugSave(collectedLetterIds, !endingCompleted);
  }, [applyDebugSave, collectedLetterIds, endingCompleted]);

  const handleDebugTriggerEnding = useCallback(() => {
    const allIds = Array.from({ length: TOTAL_LETTERS }, (_, i) => i + 1);
    setCollectedLetterIds(allIds);
    setEndingCompleted(true);
    setActiveLetter(null);
    setJournalOpen(false);
    setSettingsOpen(false);
    setConfirmOpen(false);
    screenRef.current = 'playing';
    setScreen('playing');
    gameEventBus.emit('game:resume-movement', { reason: 'menu' });
    gameEventBus.emit('debug:trigger-ending');
  }, []);

  const anyModalOpen = activeLetter !== null || activeDate !== null || settingsOpen || confirmOpen || journalOpen;
  const showHud = screen === 'playing';
  const showOrientationHint =
    screen === 'playing' && isPortrait && !orientationDismissed && !anyModalOpen;

  return (
    <main
      className="gameplay-lock relative h-full w-full overflow-hidden bg-[#26334D] text-[#E8CFA7]"
      data-area={currentArea}
      data-screen={screen}
    >
      <PhaserCanvas />

      {screen === 'menu' && (
        <MainMenu
          hasSave={hasSave}
          onStartAdventure={handleStartAdventure}
          onContinueJourney={handleContinueJourney}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {showHud && (
        <>
          <HudOverlay
            collectedCount={collectedLetterIds.length}
            areaName={areaName}
            interactPrompt={interactPrompt}
            onOpenJournal={() => setJournalOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onRequestStartOver={() => setConfirmOpen(true)}
            hasMobileControls={isMobileViewport}
          />
          <GateBanner message={gateMessage} />
          <OrientationHint
            visible={showOrientationHint}
            onDismiss={() => setOrientationDismissed(true)}
          />
          <MobileControls
            visible={isMobileViewport}
            disabled={anyModalOpen}
            canInteract={interactPrompt.visible}
          />
        </>
      )}

      <LetterPopup
        letterId={activeLetter ? activeLetter.letterId : null}
        alreadyCollected={activeLetter ? activeLetter.alreadyCollected : false}
        originX={activeLetter?.originX}
        originY={activeLetter?.originY}
        onClose={handleCloseLetter}
        isTopModal={!confirmOpen && !settingsOpen && !journalOpen && !activeDate}
      />

      <DateMomentPopup
        moment={activeDate}
        onClose={() => {
          setActiveDate(null);
          gameEventBus.emit('date:close');
        }}
      />

      <IntroModal
        open={introOpen}
        onClose={() => setIntroOpen(false)}
      />

      <MemoryJournal
        open={journalOpen}
        collectedLetterIds={collectedLetterIds}
        onClose={() => setJournalOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        audioConfig={audioConfig}
        testingMode={testingMode}
        onToggleTestingMode={() => setTestingMode((prev) => !prev)}
        onAudioChange={handleAudioChange}
        onClose={() => setSettingsOpen(false)}
      />

      <TestingPanel
        visible={testingMode}
        currentArea={currentArea}
        collectedCount={collectedLetterIds.length}
        endingCompleted={endingCompleted}
        onTeleport={handleDebugTeleport}
        onUnlockNextGate={handleDebugUnlockNextGate}
        onCollectAll={handleDebugCollectAll}
        onToggleCompanion={handleDebugToggleCompanion}
        onTriggerEnding={handleDebugTriggerEnding}
        onReset={handleConfirmStartOver}
        onClose={() => setTestingMode(false)}
      />

      <ConfirmDialog
        open={confirmOpen}
        onConfirm={handleConfirmStartOver}
        onCancel={handleCancelStartOver}
      />

      <EndingSequence
        open={screen === 'ending'}
        collectedLetterIds={collectedLetterIds}
        onRevisit={handleEndingRevisit}
        onRestart={handleConfirmStartOver}
      />
    </main>
  );
}

export default App;
