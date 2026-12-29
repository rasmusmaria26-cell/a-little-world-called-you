import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { getDateSpotById } from '../data/dateSpots.ts';
import { gameEventBus } from '../shared/events.ts';
import { MoonSkyCutscene } from './MoonSkyCutscene.tsx';

export interface DateMomentState {
  dateId: string;
  title: string;
  message: string;
}

export interface DateMomentPopupProps {
  moment: DateMomentState | null;
  onClose: () => void;
}

/** Big unmistakable 8-bit reaction stage rendered cleanly ABOVE the date card! */
function DateActionStage({
  actionId,
  triggerId,
}: {
  actionId: string | null;
  triggerId: number;
}) {
  if (!actionId || triggerId === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={`${actionId}-${triggerId}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 z-35 flex items-center justify-center overflow-hidden pb-36"
      >
        {actionId === 'sip_tea' && (
          <div className="relative flex items-center justify-center gap-12">
            <motion.div
              initial={{ x: -55, rotate: -18 }}
              animate={{ x: [-55, 16, -4], rotate: [-18, 18, -4] }}
              transition={{ duration: 0.9, ease: 'easeInOut' }}
              className="text-5xl drop-shadow-[0_4px_12px_rgba(255,232,166,0.9)]"
            >
              ☕
            </motion.div>
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.8, 0.8], opacity: [0, 1, 0] }}
              transition={{ duration: 0.75, delay: 0.32 }}
              className="absolute text-5xl text-[#FFE89E]"
            >
              ✨
            </motion.div>
            <motion.div
              initial={{ x: 55, rotate: 18, scaleX: -1 }}
              animate={{ x: [55, -16, 4], rotate: [18, -18, 4], scaleX: -1 }}
              transition={{ duration: 0.9, ease: 'easeInOut' }}
              className="text-5xl drop-shadow-[0_4px_12px_rgba(255,232,166,0.9)]"
            >
              ☕
            </motion.div>
          </div>
        )}

        {actionId === 'share_cupcake' && (
          <motion.div
            initial={{ scale: 0.2, y: 40, opacity: 0 }}
            animate={{ scale: [0.3, 1.35, 1.1], y: [40, -18, -32], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            className="flex flex-col items-center gap-1 drop-shadow-[0_8px_18px_rgba(245,155,182,0.85)]"
          >
            <span className="text-6xl">🧁</span>
            <span className="text-2xl text-[#FF8FAD]">♥ ♥ ♥</span>
          </motion.div>
        )}

        {(actionId === 'hold_hands' || actionId === 'cuddle') && (
          <motion.div
            initial={{ scale: 0.25, y: 24, opacity: 0 }}
            animate={{ scale: [0.35, 1.45, 1.15], y: [24, -20, -48], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            className="flex items-center gap-3 text-6xl text-[#FF8FAD] drop-shadow-[0_0_24px_rgba(255,143,173,0.95)]"
          >
            <span className="text-3xl text-[#FFE8A6]">✦</span>
            <span>♥</span>
            <span className="text-3xl text-[#FFE8A6]">✦</span>
          </motion.div>
        )}

        {actionId === 'butterflies' && (
          <div className="relative h-64 w-full max-w-lg">
            {[
              { x: -120, y: 40, ex: 130, ey: -60, d: 0 },
              { x: 130, y: 30, ex: -110, ey: -50, d: 0.1 },
              { x: -60, y: 70, ex: 60, ey: -80, d: 0.2 },
              { x: 70, y: 60, ex: -80, ey: -70, d: 0.3 },
              { x: 0, y: 80, ex: 30, ey: -95, d: 0.15 },
              { x: -20, y: 50, ex: -40, ey: -85, d: 0.25 },
            ].map((b, i) => (
              <motion.span
                key={i}
                initial={{ x: b.x, y: b.y, opacity: 0, scale: 0.6 }}
                animate={{ x: b.ex, y: b.ey, opacity: [0, 1, 1, 0], scale: [0.7, 1.25, 1] }}
                transition={{ duration: 2.0, delay: b.d, ease: 'easeInOut' }}
                className="absolute top-1/2 left-1/2 text-4xl drop-shadow"
              >
                🦋
              </motion.span>
            ))}
          </div>
        )}

        {actionId === 'petal_shower' && (
          <div className="fixed inset-0 overflow-hidden">
            {Array.from({ length: 28 }, (_, i) => ({
              left: (i * 19 + 4) % 98,
              delay: (i % 7) * 0.12,
              dur: 1.9 + (i % 4) * 0.35,
              size: 18 + (i % 3) * 8,
            })).map((p, i) => (
              <motion.span
                key={i}
                initial={{ y: -40, x: 0, rotate: 0, opacity: 0 }}
                animate={{
                  y: window.innerHeight + 40,
                  x: 45 + (i % 2 === 0 ? 25 : -15),
                  rotate: 360,
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: p.dur, delay: p.delay, ease: 'easeIn' }}
                style={{ left: `${p.left}%`, fontSize: `${p.size}px` }}
                className="absolute top-0 text-[#FFB6CC] drop-shadow"
              >
                🌸
              </motion.span>
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export function DateMomentPopup({ moment, onClose }: DateMomentPopupProps) {
  const [caption, setCaption] = useState('');
  const [lastActionId, setLastActionId] = useState<string | null>(null);
  const [triggerId, setTriggerId] = useState(0);
  const spot = moment ? getDateSpotById(moment.dateId) : undefined;
  const isMoonDate = moment?.dateId === 'lake_moon';

  useEffect(() => {
    setCaption(moment?.message ?? '');
    setLastActionId(null);
    setTriggerId(0);
  }, [moment]);

  const handleAction = (actionId: string, reaction: string) => {
    if (!moment) return;
    audioManager.unlock();
    audioManager.playSfx('sfx_letter_collect');
    setCaption(reaction);
    setLastActionId(actionId);
    setTriggerId((n) => n + 1);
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
    <>
      {/* Full-screen Stardew heart-event night sky pan for Moonlight Lake Bridge date! */}
      <MoonSkyCutscene
        visible={Boolean(moment && isMoonDate)}
        triggerId={triggerId}
        lastActionId={lastActionId}
      />

      {/* Big unmistakable visual reaction stage for all non-moon actions */}
      {moment && !isMoonDate && (
        <DateActionStage actionId={lastActionId} triggerId={triggerId} />
      )}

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
            className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-5"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="parchment-card relative w-full max-w-md border-[3px] border-[#3B212A] p-3 text-center text-[#3B2A22] shadow-[0_14px_40px_rgba(20,12,26,0.58)] sm:p-4">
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
                  className="font-handwriting mt-1 min-h-[2.4rem] text-[21px] leading-[1.2] font-semibold text-[#3B2A22] sm:text-[24px]"
                >
                  {caption}
                </motion.p>

                {spot && spot.actions.length > 0 && (
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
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
                  className="mt-2 inline-flex min-h-[34px] items-center justify-center border-2 border-[#3B212A] bg-[#E6557F] px-5 py-1 text-xs font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_2px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[1px]"
                >
                  Continue Exploring
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
