import { motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';

export interface MainMenuProps {
  hasSave: boolean;
  onStartAdventure: () => void;
  onContinueJourney: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  hasSave,
  onStartAdventure,
  onContinueJourney,
  onOpenSettings,
}: MainMenuProps) {
  const handleStart = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onStartAdventure();
  };

  const handleContinue = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onContinueJourney();
  };

  const handleSettings = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onOpenSettings();
  };

  return (
    <div
      data-testid="main-menu"
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#26334D]/75 p-4 backdrop-blur-[3px]"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative my-auto w-full max-w-md rounded-3xl border-2 border-[#D9A86C] bg-[#E8CFA7] p-6 text-center text-[#4A4039] shadow-[0_24px_60px_rgba(38,51,77,0.55)] sm:p-8"
      >
        {/* Cozy decorative blossom badge */}
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#D9A86C] bg-[#F5D8DB] shadow-inner"
          aria-hidden="true"
        >
          <span className="text-2xl leading-none text-[#4A4039]">✿</span>
        </motion.div>

        <h1 className="text-2xl font-extrabold tracking-tight text-[#4A4039] sm:text-3xl">
          A Little World Called You
        </h1>
        <p className="mt-2 text-sm font-medium text-[#4A4039]/80 sm:text-base">
          A tiny adventure made just for you.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          {hasSave && (
            <button
              type="button"
              data-testid="btn-continue-journey"
              onClick={handleContinue}
              className="min-h-[48px] w-full rounded-xl border-2 border-[#4A4039]/25 bg-[#E8AFC0] px-5 py-3 text-base font-bold text-[#4A4039] shadow-sm transition hover:bg-[#F5D8DB] active:scale-[0.98]"
            >
              Continue Journey
            </button>
          )}

          <button
            type="button"
            data-testid="btn-start-adventure"
            onClick={handleStart}
            className="min-h-[48px] w-full rounded-xl border-2 border-[#4A4039]/25 bg-[#D9A86C] px-5 py-3 text-base font-bold text-[#4A4039] shadow-sm transition hover:bg-[#E8AFC0] active:scale-[0.98]"
          >
            Start Adventure
          </button>

          <button
            type="button"
            data-testid="btn-settings"
            onClick={handleSettings}
            className="min-h-[44px] w-full rounded-xl border border-[#D9A86C] bg-[#F5D8DB]/60 px-5 py-2.5 text-sm font-semibold text-[#4A4039] transition hover:bg-[#F5D8DB] active:scale-[0.98]"
          >
            Settings
          </button>
        </div>

        <p className="mt-5 text-xs text-[#4A4039]/70">
          <span className="hidden sm:inline">Move with WASD or Arrow keys · Interact with E or Enter</span>
          <span className="sm:hidden">Use the joystick to move · Tap Use to interact</span>
        </p>
      </motion.div>
    </div>
  );
}
