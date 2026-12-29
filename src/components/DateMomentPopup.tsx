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

/** Crisp 8-bit pixel heart icon (no Unicode emoji) */
function PixelHeart({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 8"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="0" width="2" height="1" fill="#E6557F" />
      <rect x="6" y="0" width="2" height="1" fill="#E6557F" />
      <rect x="0" y="1" width="4" height="2" fill="#E6557F" />
      <rect x="5" y="1" width="4" height="2" fill="#E6557F" />
      <rect x="0" y="2" width="9" height="2" fill="#E6557F" />
      <rect x="1" y="4" width="7" height="1" fill="#D94570" />
      <rect x="2" y="5" width="5" height="1" fill="#D94570" />
      <rect x="3" y="6" width="3" height="1" fill="#C43862" />
      <rect x="4" y="7" width="1" height="1" fill="#C43862" />
      <rect x="2" y="1" width="1" height="1" fill="#FFB8CE" />
    </svg>
  );
}

/**
 * Compact horizontal bottom card tucked cleanly below the scene so the couple,
 * bridge, lanterns, lake reflections, and giant moon stay completely unobstructed.
 * All date action animations play purely in Phaser using crisp pixel-art sprites.
 */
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
    setCaption(reaction.replace(/♥/g, '').trim());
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
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          data-testid="date-moment-popup"
          role="dialog"
          aria-modal="true"
          className="fixed inset-x-0 bottom-2 z-40 flex justify-center px-2.5 sm:bottom-3.5 sm:px-4"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="parchment-card relative w-full max-w-3xl border-[3px] border-[#3B212A] px-3.5 py-2.5 text-[#3B2A22] shadow-[0_12px_36px_rgba(10,8,20,0.62)] sm:px-4 sm:py-3">
            <div className="pointer-events-none absolute inset-1 border border-[#D48BA2]/60" />
            <div className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              {/* Left: compact title badge + handwritten caption */}
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D48BA2] bg-[#F5D8DB] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#6E3B4F] uppercase">
                  <PixelHeart className="h-2.5 w-2.5" />
                  <span>{moment.title}</span>
                  <PixelHeart className="h-2.5 w-2.5" />
                </div>

                <motion.p
                  key={caption}
                  initial={{ opacity: 0.4, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className="font-handwriting mt-0.5 text-[19px] leading-[1.18] font-semibold text-[#3B2A22] sm:text-[21px]"
                >
                  {caption}
                </motion.p>
              </div>

              {/* Right: action buttons + Continue neatly side-by-side */}
              <div className="flex shrink-0 flex-wrap items-center justify-center gap-1.5 sm:flex-nowrap sm:justify-end sm:gap-2">
                {spot &&
                  spot.actions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      data-testid={`btn-date-action-${action.id}`}
                      onClick={() => handleAction(action.id, action.reaction)}
                      className="inline-flex min-h-[34px] items-center justify-center gap-1.5 border-2 border-[#3B212A] bg-[#F7E0B5] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#3B261A] whitespace-nowrap shadow-[0_2px_0_#3B212A] transition hover:bg-[#F5D8DB] active:translate-y-[1px]"
                    >
                      <PixelHeart className="h-2.5 w-2.5" />
                      <span>{action.label}</span>
                    </button>
                  ))}

                <button
                  type="button"
                  data-testid="btn-close-date"
                  onClick={handleClose}
                  className="inline-flex min-h-[34px] items-center justify-center border-2 border-[#3B212A] bg-[#E6557F] px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-[#FFFBF2] whitespace-nowrap shadow-[0_2px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[1px]"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
