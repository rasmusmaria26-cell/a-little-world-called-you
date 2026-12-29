import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface MoonSkyCutsceneProps {
  visible: boolean;
  triggerId: number;
  lastActionId: string | null;
}

interface StarDef {
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
}

/** Fluffy 8-bit pixel-art night cloud */
function PixelCloud({ scale = 1, tint = '#4A5785' }: { scale?: number; tint?: string }) {
  return (
    <svg
      width={Math.round(96 * scale)}
      height={Math.round(34 * scale)}
      viewBox="0 0 24 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="6" y="1" width="6" height="2" fill="#8C99CC" />
      <rect x="13" y="2" width="5" height="2" fill="#8C99CC" />
      <rect x="3" y="3" width="17" height="3" fill={tint} />
      <rect x="1" y="5" width="22" height="3" fill={tint} />
      <rect x="2" y="7" width="20" height="2" fill="#2A335C" />
    </svg>
  );
}

/** Giant crisp 8-bit luminous full moon with soft craters & glow */
function GiantPixelMoon() {
  return (
    <div className="relative flex items-center justify-center">
      {/* Triple atmospheric moonlight halo */}
      <motion.div
        animate={{ scale: [0.96, 1.05, 0.96], opacity: [0.45, 0.65, 0.45] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full sm:h-80 sm:w-80 [@media(max-height:500px)]:h-48 [@media(max-height:500px)]:w-48"
        style={{
          background:
            'radial-gradient(circle, rgba(255,248,214,0.65) 0%, rgba(216,183,216,0.28) 40%, rgba(137,155,199,0.0) 72%)',
        }}
      />
      <svg
        viewBox="0 0 32 32"
        shapeRendering="crispEdges"
        className="relative h-32 w-32 drop-shadow-[0_0_24px_rgba(255,240,195,0.75)] sm:h-40 sm:w-40 [@media(max-height:500px)]:h-24 [@media(max-height:500px)]:w-24"
        aria-label="Giant glowing full moon"
      >
        {/* Soft rounded 8-bit disc */}
        <rect x="10" y="2" width="12" height="28" fill="#FFF7D6" />
        <rect x="6" y="4" width="20" height="24" fill="#FFF7D6" />
        <rect x="4" y="6" width="24" height="20" fill="#FFF7D6" />
        <rect x="2" y="10" width="28" height="12" fill="#FFF7D6" />
        {/* Warm cream inner glow & subtle shade */}
        <rect x="12" y="4" width="10" height="2" fill="#FFFDF2" />
        <rect x="6" y="8" width="4" height="6" fill="#FFFDF2" />
        <rect x="18" y="20" width="6" height="4" fill="#F2DEC0" />
        <rect x="10" y="24" width="8" height="3" fill="#F2DEC0" />
        <rect x="24" y="14" width="4" height="8" fill="#F2DEC0" />
        {/* Cute subtle craters */}
        <rect x="10" y="10" width="4" height="3" fill="#E8D0AC" />
        <rect x="11" y="11" width="2" height="1" fill="#DAC09B" />
        <rect x="19" y="13" width="3" height="3" fill="#E8D0AC" />
        <rect x="13" y="18" width="5" height="3" fill="#E8D0AC" />
        <rect x="15" y="19" width="2" height="1" fill="#DAC09B" />
        <rect x="20" y="8" width="2" height="2" fill="#EED9B8" />
      </svg>
    </div>
  );
}

export function MoonSkyCutscene({
  visible,
  triggerId,
  lastActionId,
}: MoonSkyCutsceneProps) {
  const [holdingHands, setHoldingHands] = useState(false);

  const stars = useMemo<StarDef[]>(() => {
    const colors = ['#FFF9D6', '#FFE8A6', '#D8B7D8', '#C9DCFF'];
    return Array.from({ length: 42 }, (_, i) => ({
      left: ((i * 23 + 7) % 96) + 2,
      top: ((i * 19 + 5) % 68) + 2,
      size: i % 5 === 0 ? 4 : i % 3 === 0 ? 3 : 2,
      delay: (i % 7) * 0.4,
      duration: 1.8 + (i % 4) * 0.65,
      color: colors[i % colors.length],
    }));
  }, []);

  useEffect(() => {
    if (!visible) {
      setHoldingHands(false);
    } else if (lastActionId === 'hold_hands') {
      setHoldingHands(true);
    }
  }, [visible, lastActionId, triggerId]);

  const showShootingStars = visible && lastActionId === 'make_wish' && triggerId > 0;
  const showBigHeart = visible && lastActionId === 'hold_hands' && triggerId > 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="moon-sky-cutscene"
          initial={{ y: '100%', opacity: 0.4 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
          data-testid="moon-sky-cutscene"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #0b1026 0%, #172047 38%, #2e2e61 72%, #594c7a 100%)',
          }}
        >
          {/* Twinkling Pixel Stars */}
          {stars.map((s, i) => (
            <motion.div
              key={i}
              animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.25, 0.8] }}
              transition={{
                duration: s.duration,
                delay: s.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                left: `${s.left}%`,
                top: `${s.top}%`,
                width: `${s.size}px`,
                height: `${s.size}px`,
                backgroundColor: s.color,
              }}
              className="absolute"
            />
          ))}

          {/* Giant Luminous Pixel Full Moon */}
          <div className="absolute inset-x-0 top-[7%] flex justify-center [@media(max-height:500px)]:top-[4%]">
            <GiantPixelMoon />
          </div>

          {/* Fluffy Drifting Clouds */}
          <motion.div
            animate={{ x: ['-12%', '112%'] }}
            transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            className="absolute top-[14%] left-0 opacity-85"
          >
            <PixelCloud scale={1.15} tint="#435080" />
          </motion.div>
          <motion.div
            animate={{ x: ['112%', '-18%'] }}
            transition={{ duration: 44, repeat: Infinity, ease: 'linear' }}
            className="absolute top-[25%] left-0 opacity-75"
          >
            <PixelCloud scale={0.95} tint="#525B8C" />
          </motion.div>
          <motion.div
            animate={{ x: ['-20%', '115%'] }}
            transition={{ duration: 50, repeat: Infinity, ease: 'linear', delay: 3 }}
            className="absolute top-[36%] left-0 opacity-65"
          >
            <PixelCloud scale={1.25} tint="#38426E" />
          </motion.div>

          {/* Dramatic Streaking Shooting Stars on "Make a Wish"! */}
          <AnimatePresence>
            {showShootingStars && (
              <div key={`wish-${triggerId}`} className="absolute inset-0">
                {[
                  { top: '12%', left: '12%', delay: 0 },
                  { top: '22%', left: '28%', delay: 0.25 },
                  { top: '8%', left: '46%', delay: 0.5 },
                ].map((st, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ x: 0, y: 0, opacity: 0, scaleX: 0.3 }}
                    animate={{ x: 260, y: 120, opacity: [0, 1, 1, 0], scaleX: [0.4, 1.4, 0.5] }}
                    transition={{ duration: 1.15, delay: st.delay, ease: 'easeIn' }}
                    style={{
                      top: st.top,
                      left: st.left,
                      transform: 'rotate(24deg)',
                      boxShadow: '0 0 18px 4px rgba(255,244,180,0.85)',
                    }}
                    className="absolute h-1.5 w-24 rounded-full bg-gradient-to-r from-transparent via-[#FFE89E] to-[#FFFFFF]"
                  />
                ))}
              </div>
            )}
          </AnimatePresence>

          {/* Rising Big Heart on "Hold Hands"! */}
          <AnimatePresence>
            {showBigHeart && (
              <motion.div
                key={`heart-${triggerId}`}
                initial={{ y: 20, scale: 0.4, opacity: 0 }}
                animate={{ y: -120, scale: [0.5, 1.35, 1.1], opacity: [0, 1, 0] }}
                transition={{ duration: 1.7, ease: 'easeOut' }}
                className="absolute bottom-[40%] left-1/2 -translate-x-1/2 text-5xl text-[#FF9BB8] drop-shadow-[0_0_20px_rgba(255,155,184,0.85)]"
              >
                ♥
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bridge horizon + Couple pixel sprites gazing up at the giant moon */}
          <div className="absolute inset-x-0 bottom-[26%] flex flex-col items-center [@media(max-height:500px)]:bottom-[30%]">
            <div className="flex items-end justify-center gap-1">
              <motion.div
                animate={{ x: holdingHands ? 8 : 0, y: [0, -2, 0] }}
                transition={{
                  x: { duration: 0.45, ease: 'easeOut' },
                  y: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="h-24 w-12 brightness-90 drop-shadow-[0_-4px_14px_rgba(255,242,200,0.4)] [@media(max-height:500px)]:h-16 [@media(max-height:500px)]:w-8"
                style={{
                  backgroundImage: "url('./assets/sprites/player.png')",
                  backgroundSize: '300% 400%',
                  backgroundPosition: '0px -300%',
                  imageRendering: 'pixelated',
                }}
              />
              <motion.div
                animate={{ x: holdingHands ? -8 : 0, y: [0, -2, 0] }}
                transition={{
                  x: { duration: 0.45, ease: 'easeOut' },
                  y: { duration: 2.2, delay: 0.4, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="h-24 w-12 brightness-90 drop-shadow-[0_-4px_14px_rgba(255,212,232,0.45)] [@media(max-height:500px)]:h-16 [@media(max-height:500px)]:w-8"
                style={{
                  backgroundImage: "url('./assets/sprites/girlfriend.png')",
                  backgroundSize: '300% 400%',
                  backgroundPosition: '0px -300%',
                  imageRendering: 'pixelated',
                }}
              />
            </div>
            {/* Wooden bridge railing silhouette */}
            <div className="h-2 w-full max-w-2xl border-y-2 border-[#1A1529] bg-[#4A3126]" />
            <div className="flex w-full max-w-2xl justify-around">
              {[0, 1, 2, 3, 4, 5].map((p) => (
                <div key={p} className="h-6 w-2.5 bg-[#36221A]" />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
