import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { getLetterById } from '../data/letters.ts';
import { AREAS, TOTAL_LETTERS } from '../shared/areas.ts';

export interface LetterPopupProps {
  letterId: number | null;
  alreadyCollected: boolean;
  originX?: number;
  originY?: number;
  onClose: () => void;
  isTopModal?: boolean;
}

const INPUT_GUARD_MS = 150;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TYPEWRITER_CHAR_MS = 22;

const POP_SPARKLES = [
  { x: -115, y: -95, char: '♥', color: '#F59BB6', delay: 0.34 },
  { x: 118, y: -88, char: '✦', color: '#FFE699', delay: 0.36 },
  { x: -145, y: -25, char: '✦', color: '#D8C8F0', delay: 0.38 },
  { x: 145, y: -20, char: '♥', color: '#FF8FAD', delay: 0.37 },
];

/** Authentic 8-bit pixel-art envelope heart seal */
function PixelHeartSeal({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round((size * 7) / 8)}
      viewBox="0 0 8 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="1" y="0" width="2" height="1" fill="#A8244D" />
      <rect x="5" y="0" width="2" height="1" fill="#A8244D" />
      <rect x="0" y="1" width="4" height="2" fill="#E64572" />
      <rect x="4" y="1" width="4" height="2" fill="#E64572" />
      <rect x="1" y="1" width="1" height="1" fill="#FF8FAD" />
      <rect x="2" y="2" width="1" height="1" fill="#FF8FAD" />
      <rect x="1" y="3" width="6" height="1" fill="#E64572" />
      <rect x="2" y="4" width="4" height="1" fill="#E64572" />
      <rect x="3" y="5" width="2" height="1" fill="#A8244D" />
    </svg>
  );
}

/**
 * Generates chunky 8-bit staircase diagonal lines + solid pixel-art envelope
 * pocket matching the exact palette & crisp pixel density of the game world.
 */
function PixelEnvelopeFront() {
  const rects: Array<{ x: number; y: number; w: number; h: number; c: string }> = [];
  const W = 64;
  const H = 30;
  const OUT = '#3B212A';
  const IVORY = '#FFFBF2';
  const CREAM_L = '#F5E8D3';
  const CREAM_R = '#EFE0C6';
  const CREASE = '#D6BFA0';
  const SHADOW = '#C9AE8C';

  // Left & right V-pocket sides + bottom pocket built row-by-row on integer pixel grid!
  for (let y = 0; y < H; y += 1) {
    // Diagonal crease running from top corners (0,0) & (63,0) down toward (32,16)
    const spanTop = Math.round((y / 16) * 32);
    // Bottom front triangle rises from (0,29) & (63,29) up to (32,13)
    const botDistFromPeak = Math.max(0, y - 13);
    const botHalfW = Math.round((botDistFromPeak / 16) * 32);

    if (y < 16) {
      // Left side triangle
      rects.push({ x: 0, y, w: spanTop, h: 1, c: CREAM_L });
      if (spanTop >= 1 && spanTop < W) {
        rects.push({ x: spanTop - 1, y, w: 1, h: 1, c: CREASE });
      }
      // Right side triangle
      const rx = W - spanTop;
      rects.push({ x: rx, y, w: spanTop, h: 1, c: CREAM_R });
      if (rx >= 0 && rx < W) {
        rects.push({ x: rx, y, w: 1, h: 1, c: CREASE });
      }
    } else {
      // Fill left & right cream side edges all the way down
      rects.push({ x: 0, y, w: 32, h: 1, c: CREAM_L });
      rects.push({ x: 32, y, w: 32, h: 1, c: CREAM_R });
    }

    // Bottom ivory front V-pocket triangle overlapping cleanly on top
    if (y >= 13) {
      const bx0 = 32 - botHalfW;
      const bw = botHalfW * 2;
      if (bw > 0) {
        rects.push({ x: bx0, y, w: bw, h: 1, c: y >= 26 ? SHADOW : IVORY });
        // Crisp staircase diagonal crease edges
        rects.push({ x: bx0, y, w: 1, h: 1, c: CREASE });
        rects.push({ x: bx0 + bw - 1, y, w: 1, h: 1, c: CREASE });
      }
    }
  }

  // Crisp 2px dark plum outer 8-bit frame (left, right, bottom)
  rects.push({ x: 0, y: 0, w: 2, h: H, c: OUT });
  rects.push({ x: W - 2, y: 0, w: 2, h: H, c: OUT });
  rects.push({ x: 0, y: H - 2, w: W, h: 2, c: OUT });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="h-full w-full"
      aria-hidden="true"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
}

/** Chunky 8-bit hinged top envelope flap */
function PixelEnvelopeFlap() {
  const rects: Array<{ x: number; y: number; w: number; h: number; c: string }> = [];
  const W = 64;
  const H = 18;
  const OUT = '#3B212A';
  const IVORY = '#FFFBF2';
  const CREASE = '#D6BFA0';

  for (let y = 0; y < H; y += 1) {
    const shrink = Math.round((y / (H - 1)) * 30);
    const x0 = shrink;
    const w = W - shrink * 2;
    if (w > 0) {
      rects.push({ x: x0, y, w, h: 1, c: y < 2 ? OUT : IVORY });
      if (y >= 2) {
        rects.push({ x: x0, y, w: Math.min(2, w), h: 1, c: OUT });
        rects.push({ x: Math.max(x0, x0 + w - 2), y, w: Math.min(2, w), h: 1, c: OUT });
        if (w > 6) {
          rects.push({ x: x0 + 2, y, w: 1, h: 1, c: CREASE });
          rects.push({ x: x0 + w - 3, y, w: 1, h: 1, c: CREASE });
        }
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="h-full w-full"
      aria-hidden="true"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
}

export function LetterPopup({
  letterId,
  alreadyCollected,
  originX,
  originY,
  onClose,
  isTopModal = true,
}: LetterPopupProps) {
  const [canClose, setCanClose] = useState(false);
  const [visibleChars, setVisibleChars] = useState(0);
  const [flapOpen, setFlapOpen] = useState(false);
  const openedAtRef = useRef<number>(0);
  const closedRef = useRef<boolean>(false);

  const letter = letterId !== null ? getLetterById(letterId) : undefined;
  const fullMessage = letter?.message ?? 'A little note is waiting here for you.';
  const acrosticChar = letterId !== null ? (ALPHABET[letterId - 1] ?? String(letterId)) : '';
  const isTyping = visibleChars < fullMessage.length;

  const launchOffset = useMemo(() => {
    if (typeof window === 'undefined' || originX === undefined || originY === undefined) {
      return { x: 0, y: 120 };
    }
    return {
      x: originX - window.innerWidth / 2,
      y: originY - window.innerHeight / 2,
    };
  }, [originX, originY]);

  useEffect(() => {
    if (letterId === null) {
      setCanClose(false);
      setVisibleChars(0);
      setFlapOpen(false);
      closedRef.current = false;
      return;
    }

    openedAtRef.current = performance.now();
    closedRef.current = false;
    setCanClose(false);
    setVisibleChars(0);
    setFlapOpen(false);

    const guardTimer = window.setTimeout(() => setCanClose(true), INPUT_GUARD_MS);
    const flapTimer = window.setTimeout(() => setFlapOpen(true), 220);

    return () => {
      window.clearTimeout(guardTimer);
      window.clearTimeout(flapTimer);
    };
  }, [letterId]);

  useEffect(() => {
    if (letterId === null || visibleChars >= fullMessage.length) return;
    const prevChar = visibleChars > 0 ? fullMessage[visibleChars - 1] : '';
    const isPausePunc = prevChar === ',' || prevChar === ';';
    const isStopPunc = prevChar === '.' || prevChar === '!' || prevChar === '?';
    const delay =
      visibleChars === 0
        ? 520
        : isStopPunc
          ? 240
          : isPausePunc
            ? 140
            : TYPEWRITER_CHAR_MS;

    const step = window.setTimeout(() => {
      const nextChar = fullMessage[visibleChars] ?? '';
      if (visibleChars % 2 === 0 && /[a-zA-Z0-9]/.test(nextChar)) {
        audioManager.playTypeBlip();
      }
      setVisibleChars((c) => Math.min(fullMessage.length, c + 1));
    }, delay);
    return () => window.clearTimeout(step);
  }, [letterId, visibleChars, fullMessage]);

  const revealAll = useCallback(() => {
    setVisibleChars(fullMessage.length);
  }, [fullMessage.length]);

  const handleClose = useCallback(() => {
    if (letterId === null || closedRef.current) return;
    if (!canClose || performance.now() - openedAtRef.current < INPUT_GUARD_MS) {
      return;
    }
    closedRef.current = true;
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onClose();
  }, [canClose, letterId, onClose]);

  useEffect(() => {
    if (letterId === null || !isTopModal) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && !event.repeat) {
        event.preventDefault();
        event.stopPropagation();
        if (canClose && performance.now() - openedAtRef.current >= INPUT_GUARD_MS) {
          handleClose();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [canClose, handleClose, isTopModal, letterId]);

  const shownMessage = fullMessage.slice(0, visibleChars);

  return (
    <AnimatePresence>
      {letterId !== null && (
        <motion.div
          key={`letter-backdrop-${letterId}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#1f1930]/74 p-4 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="letter-popup-title"
          data-testid="letter-popup"
        >
          {/* Whole 8-bit envelope flies in from exact world mail sprite position & tucks back on close */}
          <motion.div
            key={`letter-envelope-flight-${letterId}`}
            initial={{
              x: launchOffset.x,
              y: launchOffset.y,
              scale: 0.16,
              rotate: -10,
              opacity: 0.5,
            }}
            animate={{
              x: 0,
              y: 44,
              scale: 1,
              rotate: 0,
              opacity: 1,
            }}
            exit={{
              x: launchOffset.x,
              y: launchOffset.y,
              scale: 0.16,
              rotate: 8,
              opacity: 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 240,
              damping: 24,
              mass: 0.88,
            }}
            onClick={() => {
              if (isTyping) revealAll();
            }}
            className="relative my-auto flex w-full max-w-[400px] scale-[0.86] flex-col items-center pt-32 min-[420px]:scale-95 sm:scale-100 sm:pt-36 [@media(max-height:500px)]:-my-10 [@media(max-height:500px)]:scale-[0.72]"
          >
            {/* Playful sparkles popping as the flap flips open */}
            {POP_SPARKLES.map((sp, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: [0, sp.x],
                  y: [0, sp.y],
                  scale: [0.4, 1.2, 0.75],
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: 0.58, delay: sp.delay, ease: 'easeOut' }}
                style={{ color: sp.color }}
                className="pointer-events-none absolute top-28 z-40 text-base font-bold drop-shadow"
              >
                {sp.char}
              </motion.span>
            ))}

            {/* 8-Bit Pocket Envelope Container */}
            <div className="relative h-[188px] w-full shadow-[0_24px_56px_rgba(20,12,26,0.68)]">
              {/* Layer 0: Envelope interior back wall (matches dark plum border & warm cream interior) */}
              <div className="absolute inset-0 z-0 border-[6px] border-[#3B212A] bg-[#DFC9AC]" />

              {/* Layer 1: Hinged 8-bit top triangle flap (flips UP cleanly behind the letter!) */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateX: 0 }}
                animate={{ rotateX: flapOpen ? -175 : 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: 'top center',
                  zIndex: flapOpen ? 1 : 30,
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-[112px]"
              >
                <PixelEnvelopeFlap />
                <div
                  className={`absolute bottom-3 left-1/2 -translate-x-1/2 transition-opacity duration-150 ${
                    flapOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  <PixelHeartSeal size={34} />
                </div>
              </motion.div>

              {/* Layer 2: Masked upward slot so paper ONLY emerges out the TOP of the envelope, never pokes out bottom! */}
              <div className="pointer-events-none absolute inset-x-0 top-[-240px] bottom-[6px] z-10 overflow-hidden">
                <motion.div
                  initial={{ y: 260, opacity: 0 }}
                  animate={{ y: flapOpen ? 0 : 260, opacity: flapOpen ? 1 : 0 }}
                  exit={{ y: 260, opacity: 0 }}
                  transition={{
                    duration: 0.54,
                    delay: flapOpen ? 0.05 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="parchment-card pointer-events-auto absolute inset-x-[18px] top-[106px] bottom-[-6px] border-[4px] border-[#3B212A] px-4 pt-3.5 text-[#4A382E] shadow-[0_-6px_22px_rgba(32,18,24,0.28)] sm:px-5"
                >
                  <div className="pointer-events-none absolute inset-x-1.5 top-1.5 bottom-1.5 border-2 border-[#D48BA2]/55" />

                  {/* Header metadata */}
                  <div className="relative mb-2.5 flex flex-wrap items-center justify-center gap-1.5 border-b-2 border-[#C9934E]/40 pb-2">
                    <h2
                      id="letter-popup-title"
                      data-testid="letter-number"
                      className="text-xs font-extrabold tracking-wide text-[#4A382E] sm:text-sm"
                    >
                      Letter #{letterId} of {TOTAL_LETTERS}
                    </h2>
                    {letter && (
                      <span className="border border-[#D48BA2] bg-[#F5D8DB] px-2 py-0.5 text-[9px] font-bold tracking-wide text-[#6E3B4F] uppercase">
                        {AREAS[letter.area].name.replace('The ', '')}
                      </span>
                    )}
                    {alreadyCollected && (
                      <span className="border border-[#B8A9D6] bg-[#EDE7F7] px-2 py-0.5 text-[9px] font-bold text-[#4A382E]">
                        Saved
                      </span>
                    )}
                  </div>

                  {/* Handwritten Parchment Body with Golden Drop-Cap */}
                  <div className="parchment-inner relative flex min-h-[90px] items-center gap-3 border-2 border-[#C9934E]/55 px-3 py-3">
                    <div
                      aria-hidden="true"
                      className="font-script flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#3B212A]/45 bg-gradient-to-br from-[#FFF4CC] via-[#F2CA78] to-[#D99B45] text-2xl font-bold text-[#4A3022] shadow-sm"
                    >
                      {acrosticChar}
                    </div>
                    <p
                      data-testid="letter-message"
                      className="font-handwriting flex-1 text-left text-[22px] leading-[1.24] font-semibold text-[#3B2A22] sm:text-[24px]"
                    >
                      {shownMessage}
                      {isTyping && (
                        <span
                          aria-hidden="true"
                          className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#C96E88] align-middle"
                        />
                      )}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Layer 3: Crisp 8-bit Front V-Pocket (overlaps bottom of letter seamlessly!) */}
              <div className="pointer-events-none absolute inset-0 z-20">
                <PixelEnvelopeFront />
                <div className="absolute top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <PixelHeartSeal size={32} />
                </div>
              </div>

              {/* Crisp 8-bit Continue Button resting cleanly on the front pocket lip */}
              <div className="absolute inset-x-0 bottom-3.5 z-30 flex flex-col items-center gap-1">
                <button
                  type="button"
                  data-testid="btn-letter-continue"
                  onClick={handleClose}
                  className="inline-flex min-h-[38px] items-center justify-center border-[3px] border-[#3B212A] bg-[#E6557F] px-6 py-1.5 text-xs font-extrabold tracking-wide text-[#FFFBF2] shadow-[0_3px_0_#3B212A] transition hover:bg-[#F26E95] active:translate-y-[2px] active:shadow-[0_1px_0_#3B212A] sm:text-sm"
                >
                  Continue
                </button>
                <span className="text-[10px] font-bold text-[#5C3D42]">
                  {isTyping ? 'Tap letter to reveal · ' : ''}Enter / Esc to close
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
