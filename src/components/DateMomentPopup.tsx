import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { getDateSpotById } from '../data/dateSpots.ts';
import { gameEventBus } from '../shared/events.ts';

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
  const [caption, setCaption] = useState('');
  const spot = moment ? getDateSpotById(moment.dateId) : undefined;

  useEffect(() => {
    setCaption(moment?.message ?? '');
  }, [moment]);

  const handleAction = (actionId: string, reaction: string) => {
    if (!moment) return;
    audioManager.unlock();
    audioManager.playSfx('sfx_letter_collect');
    setCaption(reaction);
    gameEventBus.emit('date:action', {
      dateId: moment.dateId,
      actionId,
    });
  };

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
          className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-6"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="parchment-card relative w-full max-w-md border-[3px] border-[#3B212A] p-3.5 text-center text-[#3B2A22] shadow-[0_14px_40px_rgba(20,12,26,0.58)] sm:p-4">
            <div className="pointer-events-none absolute inset-1.5 border border-[#D48BA2]/65" />
            <div className="relative">
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#D48BA2] bg-[#F5D8DB] px-3 py-0.5 text-[10px] font-extrabold tracking-wide text-[#6E3B4F] uppercase">
                <span>♥</span>
                <span>{moment.title}</span>
                <span>♥</span>
              </div>

              <motion.p
                key={caption}
                initial={{ opacity: 0.35, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24 }}
                className="font-handwriting mt-1 min-h-[2.8rem] text-[22px] leading-[1.22] font-semibold text-[#3B2A22] sm:text-[25px]"
              >
                {caption}
              </motion.p>

              {/* Bespoke Cute Interactive Date Action Buttons */}
              {spot && spot.actions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                  {spot.actions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      data-testid={`btn-date-action-${action.id}`}
                      onClick={() => handleAction(action.id, action.reaction)}
                      className="inline-flex min-h-[34px] items-center justify-center border-2 border-[#3B212A] bg-[#F7E0B5] px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-[#3B261A] shadow-[0_2px_0_#3B212A] transition hover:bg-[#F5D8DB] active:translate-y-[1px] sm:text-xs"
                    >
                      ♥ {action.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                data-testid="btn-close-date"
                onClick={handleClose}
                className="mt-2.5 inline-flex min-h-[34px] items-center justify-center border-2 border-[#3B212A] bg-[#E6557F] px-5 py-1 text-xs font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_2px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[1px]"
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
