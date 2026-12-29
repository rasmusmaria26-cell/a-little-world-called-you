import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';

export interface ConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, onConfirm, onCancel }: ConfirmDialogProps) {
  const handleConfirm = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onConfirm();
  };

  const handleCancel = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onCancel();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#26334D]/70 p-4 backdrop-blur-[2px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          data-testid="confirm-dialog"
        >
          <motion.div
            key="confirm-card"
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="my-auto w-full max-w-sm rounded-2xl border-2 border-[#D9A86C] bg-[#E8CFA7] p-6 text-center text-[#4A4039] shadow-[0_20px_50px_rgba(38,51,77,0.5)]"
          >
            <h2 id="confirm-dialog-title" className="text-lg font-bold text-[#4A4039]">
              Start Over?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A4039]/85">
              This will reset your collected letters back to 0/26 and return you to The Little
              Bedroom. Your audio settings will be kept.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                data-testid="btn-cancel-start-over"
                onClick={handleCancel}
                className="min-h-[44px] flex-1 rounded-xl border border-[#D9A86C] bg-[#F5D8DB]/65 px-4 py-2 text-sm font-bold text-[#4A4039] transition hover:bg-[#F5D8DB] active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="btn-confirm-start-over"
                onClick={handleConfirm}
                className="min-h-[44px] flex-1 rounded-xl border-2 border-[#4A4039]/25 bg-[#E8AFC0] px-4 py-2 text-sm font-bold text-[#4A4039] transition hover:bg-[#D9A86C] active:scale-[0.98]"
              >
                Confirm
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
