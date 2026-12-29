import { useMemo } from 'react';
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
  const stars = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        left: ((i * 29 + 5) % 96) + 2,
        top: ((i * 17 + 4) % 58) + 2,
        size: i % 5 === 0 ? 4 : i % 3 === 0 ? 3 : 2,
        delay: (i % 6) * 0.45,
        dur: 2 + (i % 4) * 0.6,
      })),
    []
  );

  const petals = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: (i * 13 + 3) % 98,
        delay: (i % 8) * 0.9,
        dur: 7 + (i % 4) * 1.4,
        size: 12 + (i % 3) * 4,
      })),
    []
  );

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
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto p-3 sm:p-4"
      style={{
        background:
          'linear-gradient(180deg, #131936 0%, #242652 34%, #4f3d6e 66%, #996582 88%, #d9979a 100%)',
      }}
    >
      {/* Twinkling Night Stars */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {stars.map((s, i) => (
          <motion.div
            key={i}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
            }}
            className="absolute bg-[#FFF6D6]"
          />
        ))}

        {/* Soft Glowing Crescent / Full Moon Halo in upper-right sky */}
        <motion.div
          animate={{ scale: [0.96, 1.05, 0.96], opacity: [0.7, 0.9, 0.7] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[8%] right-[12%] h-24 w-24 rounded-full sm:h-32 sm:w-32"
          style={{
            background:
              'radial-gradient(circle, rgba(255,248,214,0.92) 0%, rgba(255,226,184,0.45) 36%, rgba(216,183,216,0.0) 72%)',
          }}
        />
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="absolute top-[11%] right-[15%] h-12 w-12 drop-shadow-[0_0_16px_rgba(255,242,190,0.85)] sm:h-16 sm:w-16"
        >
          <rect x="5" y="1" width="6" height="14" fill="#FFF8DC" />
          <rect x="3" y="2" width="10" height="12" fill="#FFF8DC" />
          <rect x="2" y="3" width="12" height="10" fill="#FFF8DC" />
          <rect x="1" y="5" width="14" height="6" fill="#FFF8DC" />
          <rect x="5" y="5" width="2" height="2" fill="#EBD5B0" />
          <rect x="9" y="9" width="2" height="2" fill="#EBD5B0" />
        </svg>

        {/* Drifting Fluffy Pixel Clouds */}
        <motion.svg
          animate={{ x: ['-15%', '115%'] }}
          transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
          viewBox="0 0 24 8"
          shapeRendering="crispEdges"
          className="absolute top-[18%] left-0 h-8 w-24 opacity-55"
        >
          <rect x="6" y="1" width="7" height="2" fill="#D8B7D8" />
          <rect x="3" y="3" width="17" height="3" fill="#6F5F8E" />
          <rect x="1" y="5" width="22" height="3" fill="#524670" />
        </motion.svg>
        <motion.svg
          animate={{ x: ['115%', '-20%'] }}
          transition={{ duration: 50, repeat: Infinity, ease: 'linear' }}
          viewBox="0 0 24 8"
          shapeRendering="crispEdges"
          className="absolute top-[30%] left-0 h-7 w-20 opacity-45"
        >
          <rect x="8" y="1" width="6" height="2" fill="#F5D8DB" />
          <rect x="3" y="3" width="17" height="3" fill="#7D5E82" />
          <rect x="1" y="5" width="22" height="3" fill="#5E4668" />
        </motion.svg>

        {/* Floating Cherry Blossom Petals */}
        {petals.map((p, i) => (
          <motion.span
            key={i}
            animate={{
              y: ['-8vh', '108vh'],
              x: [0, i % 2 === 0 ? 38 : -32],
              rotate: [0, 320],
              opacity: [0, 0.85, 0.85, 0],
            }}
            transition={{
              duration: p.dur,
              delay: p.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ left: `${p.left}%`, fontSize: `${p.size}px` }}
            className="absolute top-0 text-[#FFD1E0]"
          >
            ❀
          </motion.span>
        ))}

        {/* Layered Dusk Hills & Distant Cherry Blossom Tree Silhouettes */}
        <svg
          viewBox="0 0 1200 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[28vh] w-full"
        >
          <path d="M0,120 Q280,45 580,115 T1200,95 L1200,220 L0,220 Z" fill="#36284d" />
          <path d="M0,150 Q360,95 720,148 T1200,130 L1200,220 L0,220 Z" fill="#231c36" />
          {/* Tiny warm glowing cottage & lantern lights on the hills */}
          <circle cx="240" cy="145" r="3.5" fill="#FFE699" opacity="0.85" />
          <circle cx="960" cy="138" r="3.5" fill="#FFE699" opacity="0.85" />
          <circle cx="1040" cy="146" r="2.5" fill="#FFB8CE" opacity="0.75" />
        </svg>

        {/* Decorative lush cherry blossom tree peeking from left corner */}
        <img
          src="./assets/sprites/cherry_tree.png"
          alt=""
          className="absolute bottom-[4%] left-[2%] hidden h-36 w-36 drop-shadow-[0_12px_20px_rgba(16,10,28,0.65)] sm:block md:h-44 md:w-44"
          style={{ imageRendering: 'pixelated' }}
        />
        <img
          src="./assets/sprites/cherry_tree.png"
          alt=""
          className="absolute right-[2%] bottom-[4%] hidden h-32 w-32 -scale-x-100 drop-shadow-[0_12px_20px_rgba(16,10,28,0.65)] sm:block md:h-40 md:w-40"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* Heirloom Ornate Title Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: 'easeOut' }}
        className="parchment-card relative z-10 my-auto w-full max-w-md rounded-3xl border-[3px] border-[#C9934E] p-5 text-center text-[#4A382E] sm:p-7 [@media(max-height:500px)]:max-w-lg [@media(max-height:500px)]:p-3.5"
      >
        {/* Ornate double-line frame + corner blossoms */}
        <div className="pointer-events-none absolute inset-2 rounded-[18px] border border-[#D48BA2]/65" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3.5 text-xs text-[#C9934E]">✿</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3.5 text-xs text-[#C9934E]">✿</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3.5 text-xs text-[#C9934E]">✿</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-3.5 bottom-3 text-xs text-[#C9934E]">✿</span>

        {/* Cute Pixel-Art Couple Standing Together Above the Title */}
        <div className="relative mx-auto mb-2.5 flex w-fit items-end justify-center gap-1.5 rounded-2xl border-2 border-[#D48BA2]/75 bg-gradient-to-b from-[#FFF3F6] to-[#F5D8DB] px-5 py-1.5 shadow-[0_0_24px_rgba(232,175,192,0.5)] [@media(max-height:500px)]:mb-1.5 [@media(max-height:500px)]:py-1">
          <div
            aria-hidden="true"
            className="h-14 w-7 shrink-0 sm:h-16 sm:w-8 [@media(max-height:500px)]:h-11 [@media(max-height:500px)]:w-[22px]"
            style={{
              backgroundImage: "url('./assets/sprites/player.png')",
              backgroundSize: '300% 400%',
              backgroundPosition: '0px 0px',
              imageRendering: 'pixelated',
            }}
          />
          <motion.span
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="wax-seal mb-3 flex h-6 w-6 items-center justify-center rounded-full text-xs text-[#FFF5F7]"
            aria-hidden="true"
          >
            ♥
          </motion.span>
          <div
            aria-hidden="true"
            className="h-14 w-7 shrink-0 sm:h-16 sm:w-8 [@media(max-height:500px)]:h-11 [@media(max-height:500px)]:w-[22px]"
            style={{
              backgroundImage: "url('./assets/sprites/girlfriend.png')",
              backgroundSize: '300% 400%',
              backgroundPosition: '0px 0px',
              imageRendering: 'pixelated',
            }}
          />
        </div>

        <h1 className="font-script relative text-3xl font-bold tracking-wide text-[#4A2E28] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-4xl [@media(max-height:500px)]:text-2xl">
          A Little World Called You
        </h1>
        <p className="font-handwriting relative mt-0.5 text-[21px] font-semibold text-[#7A4B56] sm:text-[23px] [@media(max-height:500px)]:text-lg">
          A tiny adventure made just for you · 26 letters await ♥
        </p>

        <div className="relative mt-4 flex flex-col gap-2.5 [@media(max-height:500px)]:mt-2.5 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2">
          {hasSave && (
            <button
              type="button"
              data-testid="btn-continue-journey"
              onClick={handleContinue}
              className="min-h-[44px] w-full flex-1 border-[3px] border-[#3B212A] bg-[#E6557F] px-4 py-2 text-sm font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_3px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[2px] active:shadow-[0_1px_0_#3B212A] sm:text-base [@media(max-height:500px)]:min-h-[38px] [@media(max-height:500px)]:text-xs"
            >
              Continue Journey
            </button>
          )}

          <button
            type="button"
            data-testid="btn-start-adventure"
            onClick={handleStart}
            className="min-h-[44px] w-full flex-1 border-[3px] border-[#3B212A] bg-[#E0A75E] px-4 py-2 text-sm font-extrabold tracking-wide text-[#3B261A] shadow-[0_3px_0_#3B212A] transition hover:bg-[#F0BE78] active:translate-y-[2px] active:shadow-[0_1px_0_#3B212A] sm:text-base [@media(max-height:500px)]:min-h-[38px] [@media(max-height:500px)]:text-xs"
          >
            Start Adventure
          </button>

          <button
            type="button"
            data-testid="btn-settings"
            onClick={handleSettings}
            className="min-h-[40px] w-full border-2 border-[#3B212A]/45 bg-[#F5D8DB] px-4 py-1.5 text-xs font-bold text-[#4A3022] shadow-sm transition hover:bg-[#FFE8EE] active:scale-[0.98] sm:text-sm [@media(max-height:500px)]:min-h-[38px] [@media(max-height:500px)]:w-auto [@media(max-height:500px)]:text-xs"
          >
            Settings
          </button>
        </div>

        <p className="relative mt-3.5 text-[11px] font-medium text-[#6B5040] [@media(max-height:500px)]:mt-2">
          <span className="hidden sm:inline">Move with WASD or Arrow keys · Interact with E or Enter</span>
          <span className="sm:hidden">Use the joystick to move · Tap Use to interact</span>
        </p>
      </motion.div>
    </div>
  );
}
