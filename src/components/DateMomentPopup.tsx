import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';

export interface DateMomentState {
  dateId: string;
  title: string;
  message: string;
}

export interface DateMomentPopupProps {
  moment: DateMomentState | null;
  onClose: () => void;
}

export function DateMomentPopup({ moment, onClose }: DateMomentPopupProps) {
  const handleClose = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onClose();
  };

  return (
    <AnimatePresence>
      {moment && (
        <motion.div
          key={`date-${moment.dateId}`}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          data-testid="date-moment-popup"
          role="dialog"
          aria-modal="true"
          className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-3 sm:bottom-8"
        >
          <div className="parchment-card relative w-full max-w-md border-[3px] border-[#3B212A] p-4 text-center text-[#3B2A22] shadow-[0_14px_40px_rgba(20,12,26,0.55)]">
            <div className="pointer-events-none absolute inset-1.5 border border-[#D48BA2]/65" />
            <div className="relative">
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#D48BA2] bg-[#F5D8DB] px-3 py-0.5 text-[10px] font-extrabold tracking-wide text-[#6E3B4F] uppercase">
                <span>♥</span>
                <span>{moment.title}</span>
                <span>♥</span>
              </div>
              <p className="font-handwriting mt-1.5 text-[23px] leading-[1.25] font-semibold text-[#3B2A22] sm:text-[26px]">
                {moment.message}
              </p>
              <button
                type="button"
                data-testid="btn-close-date"
                onClick={handleClose}
                className="mt-3 inline-flex min-h-[36px] items-center justify-center border-2 border-[#3B212A] bg-[#E6557F] px-5 py-1 text-xs font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_2px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[1px]"
              >
                Continue Exploring
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
