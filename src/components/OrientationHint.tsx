import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';

export interface OrientationHintProps {
  visible: boolean;
  onDismiss: () => void;
}

export function OrientationHint({ visible, onDismiss }: OrientationHintProps) {
  const handleDismiss = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onDismiss();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-15 flex justify-center px-3">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="orientation-hint-banner"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            data-testid="orientation-hint"
            className="pointer-events-auto flex max-w-xs items-center gap-2.5 rounded-xl border border-[#D9A86C]/85 bg-[#4A4039]/90 px-3 py-1.5 text-[11px] font-medium text-[#E8CFA7] shadow-md backdrop-blur-sm"
          >
            <span>Rotate to landscape for the coziest view</span>
            <button
              type="button"
              data-testid="btn-dismiss-orientation"
              onClick={handleDismiss}
              aria-label="Dismiss orientation hint"
              className="rounded-lg border border-[#D9A86C]/60 bg-[#E8CFA7]/15 px-2 py-0.5 text-[11px] font-bold text-[#F5D8DB] transition hover:bg-[#E8CFA7]/25"
            >
              OK
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
