import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { TOTAL_LETTERS } from '../shared/areas.ts';
import type { InteractKind } from '../shared/types.ts';

export interface InteractPromptState {
  visible: boolean;
  kind: InteractKind | null;
  label: string;
  targetId?: number;
}

export interface HudOverlayProps {
  collectedCount: number;
  areaName: string;
  interactPrompt: InteractPromptState;
  onOpenJournal: () => void;
  onOpenSettings: () => void;
  onRequestStartOver: () => void;
  hasMobileControls?: boolean;
}

export function HudOverlay({
  collectedCount,
  areaName,
  interactPrompt,
  onOpenJournal,
  onOpenSettings,
  onRequestStartOver,
  hasMobileControls = false,
}: HudOverlayProps) {
  const handleJournal = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onOpenJournal();
  };

  const handleSettings = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onOpenSettings();
  };

  const handleStartOver = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onRequestStartOver();
  };

  return (
    <div
      data-testid="hud-overlay"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between sm:p-4"
    >
      {/* Minimal Cozy Top Bar (stays compact on a single row even on narrow phones) */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-2xl border border-[#D9A86C]/80 bg-[#4A4039]/88 px-2.5 py-1 text-[#E8CFA7] shadow-md backdrop-blur-sm sm:gap-2 sm:px-3 sm:py-1.5">
          <span
            data-testid="hud-letter-count"
            className="shrink-0 rounded-lg bg-[#E8AFC0]/25 px-1.5 py-0.5 text-[11px] font-extrabold tracking-wide text-[#F5D8DB] sm:px-2 sm:text-sm"
          >
            {collectedCount}/{TOTAL_LETTERS}
          </span>
          <span className="hidden text-[#D9A86C]/60 sm:inline" aria-hidden="true">
            ·
          </span>
          <span
            data-testid="hud-area-name"
            className="truncate text-[11px] font-semibold text-[#E8CFA7] sm:text-sm"
          >
            {areaName}
          </span>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            data-testid="btn-journal"
            onClick={handleJournal}
            className="min-h-[34px] rounded-xl border border-[#E8AFC0]/80 bg-[#4A4039]/88 px-2.5 py-1 text-[11px] font-bold text-[#F5D8DB] shadow-md backdrop-blur-sm transition hover:bg-[#4A4039] hover:text-[#FFF5F7] active:scale-[0.97] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-sm"
          >
            Letters
          </button>
          <button
            type="button"
            data-testid="btn-settings"
            onClick={handleSettings}
            className="min-h-[34px] rounded-xl border border-[#D9A86C]/80 bg-[#4A4039]/88 px-2.5 py-1 text-[11px] font-bold text-[#E8CFA7] shadow-md backdrop-blur-sm transition hover:bg-[#4A4039] hover:text-[#F5D8DB] active:scale-[0.97] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-sm"
          >
            Settings
          </button>
          <button
            type="button"
            data-testid="btn-start-over"
            onClick={handleStartOver}
            className="min-h-[34px] rounded-xl border border-[#E8AFC0]/70 bg-[#4A4039]/88 px-2.5 py-1 text-[11px] font-bold text-[#F5D8DB] shadow-md backdrop-blur-sm transition hover:bg-[#4A4039] active:scale-[0.97] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-sm"
          >
            <span className="hidden sm:inline">Start Over</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      </div>

      {/* Bottom Floating Interaction Hint */}
      <div
        className={`flex justify-center ${hasMobileControls ? 'pb-28 sm:pb-6' : 'pb-3 sm:pb-5'}`}
      >
        <AnimatePresence>
          {interactPrompt.visible && (
            <motion.div
              key="interact-hint"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              data-testid="hud-interact-hint"
              className="pointer-events-none rounded-full border border-[#D9A86C] bg-[#4A4039]/92 px-4 py-1.5 text-xs font-semibold text-[#E8CFA7] shadow-lg backdrop-blur-sm sm:text-sm"
            >
              <span className="mr-1.5 rounded bg-[#E8AFC0]/25 px-1.5 py-0.5 text-[11px] font-bold text-[#F5D8DB]">
                E / Enter
              </span>
              <span>{interactPrompt.label || 'Interact'}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
