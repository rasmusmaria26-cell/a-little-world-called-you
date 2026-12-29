import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';

export interface IntroModalProps {
  open: boolean;
  onClose: () => void;
}

function PixelSparkle() {
  return (
    <svg viewBox="0 0 7 7" shapeRendering="crispEdges" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <rect x="3" y="0" width="1" height="7" fill="#FFE07D" />
      <rect x="0" y="3" width="7" height="1" fill="#FFE07D" />
      <rect x="2" y="2" width="3" height="3" fill="#FFF7D6" />
      <rect x="3" y="3" width="1" height="1" fill="#FFFFFF" />
    </svg>
  );
}

function PixelEnvelopeIcon() {
  return (
    <svg viewBox="0 0 9 7" shapeRendering="crispEdges" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <rect x="0" y="0" width="9" height="7" fill="#3B212A" />
      <rect x="1" y="1" width="7" height="5" fill="#FFF6E8" />
      <rect x="1" y="1" width="1" height="1" fill="#E8CFB8" />
      <rect x="7" y="1" width="1" height="1" fill="#E8CFB8" />
      <rect x="2" y="2" width="1" height="1" fill="#E8CFB8" />
      <rect x="6" y="2" width="1" height="1" fill="#E8CFB8" />
      <rect x="3" y="3" width="3" height="2" fill="#E6557F" />
    </svg>
  );
}

function PixelHeartIcon() {
  return (
    <svg viewBox="0 0 9 8" shapeRendering="crispEdges" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <rect x="1" y="0" width="2" height="1" fill="#E6557F" />
      <rect x="6" y="0" width="2" height="1" fill="#E6557F" />
      <rect x="0" y="1" width="9" height="3" fill="#E6557F" />
      <rect x="1" y="4" width="7" height="1" fill="#D94570" />
      <rect x="2" y="5" width="5" height="1" fill="#D94570" />
      <rect x="3" y="6" width="3" height="1" fill="#C43862" />
      <rect x="4" y="7" width="1" height="1" fill="#C43862" />
      <rect x="2" y="1" width="1" height="1" fill="#FFB8CE" />
    </svg>
  );
}

export function IntroModal({ open, onClose }: IntroModalProps) {
  const handleStart = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="intro-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          data-testid="intro-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c152b]/70 p-4 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="parchment-card relative w-full max-w-sm border-[3px] border-[#3B212A] p-5 text-center text-[#3B2A22] shadow-[0_14px_40px_rgba(12,8,22,0.6)] sm:p-6"
          >
            <div className="pointer-events-none absolute inset-1.5 border border-[#D48BA2]/65" />

            <div className="relative">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D48BA2] bg-[#F5D8DB] px-3 py-0.5 text-[10px] font-extrabold tracking-wide text-[#6E3B4F] uppercase">
                <PixelHeartIcon />
                <span>A Little Guide</span>
                <PixelHeartIcon />
              </div>

              <h2 className="font-script mt-2 text-3xl font-bold text-[#4A2826]">
                Welcome Home!
              </h2>

              <ul className="mt-3 space-y-2.5 text-left text-xs font-semibold text-[#4A362C] sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <PixelSparkle />
                  <span>
                    Walk around with <strong>WASD / Arrows</strong> (or the touch joystick on mobile).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PixelEnvelopeIcon />
                  <span>
                    Check <strong>sparkling drawers, cupboards &amp; shelves</strong> with{' '}
                    <strong>E / Enter / Use</strong> to uncover hidden letters.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PixelHeartIcon />
                  <span>
                    Find all <strong>26 A–Z letters</strong> to open your{' '}
                    <strong>Birthday Gift</strong> and unlock sweet couple dates!
                  </span>
                </li>
              </ul>

              <button
                type="button"
                data-testid="btn-intro-go"
                onClick={handleStart}
                className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center border-2 border-[#3B212A] bg-[#E6557F] px-5 py-2 text-sm font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_3px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[1px]"
              >
                Let&apos;s Go!
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
