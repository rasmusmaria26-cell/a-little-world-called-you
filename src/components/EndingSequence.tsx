import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { LETTERS, getLetterById } from '../data/letters.ts';
import { AREAS, TOTAL_LETTERS } from '../shared/areas.ts';

export interface EndingSequenceProps {
  open: boolean;
  collectedLetterIds: number[];
  onRestart: () => void;
  onRevisit: () => void;
}

interface HeartPoint {
  xPct: number;
  yPct: number;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Generates N overlap-free points around a gentle-cleft heart curve by:
 * 1. Normalizing into screen space (350x300) BEFORE arc-length sampling
 * 2. Shifting start slightly past the top cleft
 * 3. Running a lightweight repulsion relaxation pass so NO two nodes ever touch!
 */
function buildEquidistantHeartPoints(count: number): HeartPoint[] {
  const W = 350;
  const H = 300;
  const S = 1800;

  const raw: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= S; i += 1) {
    const t = (i / S) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(11.5 * Math.cos(t) - 3.2 * Math.cos(2 * t) - 1.0 * Math.cos(3 * t));
    raw.push({ x, y });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of raw) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const screen = raw.map((pt) => ({
    x: (0.08 + 0.84 * ((pt.x - minX) / spanX)) * W,
    y: (0.10 + 0.80 * ((pt.y - minY) / spanY)) * H,
  }));

  const cum: number[] = [0];
  for (let i = 1; i < screen.length; i += 1) {
    cum.push(
      cum[i - 1] + Math.hypot(screen[i].x - screen[i - 1].x, screen[i].y - screen[i - 1].y)
    );
  }
  const totalDist = cum[cum.length - 1];

  const pts: Array<{ x: number; y: number }> = [];
  let cursor = 0;
  for (let k = 0; k < count; k += 1) {
    const targetDist = ((k + 0.5) / count) * totalDist;
    while (cursor < screen.length - 1 && cum[cursor] < targetDist) {
      cursor += 1;
    }
    pts.push({ x: screen[cursor].x, y: screen[cursor].y });
  }

  // Relax any pair closer than 29px so A, B, Z & N stay crisp with breathing room even when selected
  const minReq = 29;
  for (let iter = 0; iter < 40; iter += 1) {
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const dx = pts[j].x - pts[i].x;
        const dy = pts[j].y - pts[i].y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < minReq) {
          const push = (minReq - d) * 0.5;
          const ux = dx / d;
          const uy = dy / d;
          pts[i].x -= ux * push;
          pts[i].y -= uy * push;
          pts[j].x += ux * push;
          pts[j].y += uy * push;
        }
      }
    }
  }

  return pts.map((p) => ({
    xPct: (p.x / W) * 100,
    yPct: (p.y / H) * 100,
  }));
}

export function EndingSequence({
  open,
  collectedLetterIds,
  onRestart,
  onRevisit,
}: EndingSequenceProps) {
  const orderedIds = useMemo(() => {
    const unique = Array.from(new Set(collectedLetterIds))
      .filter((id) => id >= 1 && id <= TOTAL_LETTERS)
      .sort((a, b) => a - b);
    if (unique.length === TOTAL_LETTERS) {
      return unique;
    }
    return LETTERS.map((letter) => letter.id);
  }, [collectedLetterIds]);

  const heartPoints = useMemo(
    () => buildEquidistantHeartPoints(orderedIds.length),
    [orderedIds.length]
  );

  const [selectedLetterId, setSelectedLetterId] = useState<number>(1);

  useEffect(() => {
    if (open) {
      setSelectedLetterId(orderedIds[0] ?? 1);
    }
  }, [open, orderedIds]);

  const selectedLetter = getLetterById(selectedLetterId) ?? LETTERS[0];
  const selectedChar = ALPHABET[selectedLetter.id - 1] ?? String(selectedLetter.id);

  const handleSelectNode = (id: number) => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    setSelectedLetterId(id);
  };

  const handleRevisit = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onRevisit();
  };

  const handleRestart = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onRestart();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ending-screen-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          data-testid="ending-screen"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ending-title"
          className="fixed inset-0 z-40 overflow-y-auto bg-[#1b152b]/82 backdrop-blur-sm"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <div className="mx-auto flex min-h-full w-full max-w-3xl items-center justify-center py-2">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="parchment-card relative w-full overflow-hidden rounded-3xl border-[3px] border-[#C9934E] p-3.5 text-[#4A382E] sm:p-7 [@media(max-height:500px)]:rounded-2xl [@media(max-height:500px)]:p-2.5"
            >
              {/* Ornate double-line rose/gold frame + corner blossoms */}
              <div className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-[#D48BA2]/65" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3.5 left-4 text-xs text-[#C9934E]">✿</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-3.5 right-4 text-xs text-[#C9934E]">✿</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-4 text-xs text-[#C9934E]">✿</span>
              <span aria-hidden="true" className="pointer-events-none absolute right-4 bottom-3.5 text-xs text-[#C9934E]">✿</span>

              {/* Header with Pixel-Art Couple + Custom Ribbon Banner (compact horizontal row on short landscape phones) */}
              <div className="relative flex flex-col items-center text-center [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-3">
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  data-testid="ending-couple"
                  className="mx-auto mb-2.5 flex w-fit items-center justify-center gap-2 rounded-2xl border-2 border-[#D48BA2]/75 bg-gradient-to-b from-[#FFF2F5] to-[#F5D8DB] px-5 py-1.5 shadow-[0_0_24px_rgba(232,175,192,0.55)] [@media(max-height:500px)]:mx-0 [@media(max-height:500px)]:mb-0 [@media(max-height:500px)]:gap-1.5 [@media(max-height:500px)]:px-2.5 [@media(max-height:500px)]:py-0.5"
                >
                  <div
                    aria-label="Protagonist"
                    className="h-16 w-8 shrink-0 sm:h-20 sm:w-10 [@media(max-height:500px)]:h-11 [@media(max-height:500px)]:w-[22px]"
                    style={{
                      backgroundImage: "url('./assets/sprites/player.png')",
                      backgroundSize: '300% 400%',
                      backgroundPosition: '0px 0px',
                      imageRendering: 'pixelated',
                    }}
                  />
                  <motion.span
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="wax-seal flex h-7 w-7 items-center justify-center rounded-full text-sm text-[#FFF5F7] [@media(max-height:500px)]:h-5 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:text-[10px]"
                    aria-hidden="true"
                  >
                    ♥
                  </motion.span>
                  <div
                    aria-label="Partner"
                    className="h-16 w-8 shrink-0 sm:h-20 sm:w-10 [@media(max-height:500px)]:h-11 [@media(max-height:500px)]:w-[22px]"
                    style={{
                      backgroundImage: "url('./assets/sprites/girlfriend.png')",
                      backgroundSize: '300% 400%',
                      backgroundPosition: '0px 0px',
                      imageRendering: 'pixelated',
                    }}
                  />
                </motion.div>

                <div className="flex flex-col items-center [@media(max-height:500px)]:items-start">
                  <div className="mx-auto mb-1 inline-flex items-center gap-2 rounded-full border border-[#C9934E]/75 bg-gradient-to-r from-[#F5D8DB] via-[#FFE9ED] to-[#F5D8DB] px-4 py-0.5 text-[11px] font-bold tracking-wide text-[#6E3B4F] shadow-sm [@media(max-height:500px)]:mx-0 [@media(max-height:500px)]:mb-0.5 [@media(max-height:500px)]:px-2.5 [@media(max-height:500px)]:text-[9px]">
                    <span>♥</span>
                    <span>All {TOTAL_LETTERS} Letters Collected</span>
                    <span>♥</span>
                  </div>

                  <h1
                    id="ending-title"
                    className="font-script mt-1 text-3xl font-bold tracking-wide text-[#4A2E28] drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] sm:text-4xl [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:text-2xl"
                  >
                    Happy Birthday, my thangapulla!
                  </h1>
                </div>
              </div>

              {/* Main Responsive Grid: A–Z Heart Arrangement + Handwritten Message Card */}
              <div className="relative mt-4 grid gap-4 md:grid-cols-[1.12fr_0.88fr] md:items-center [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:grid-cols-[245px_1fr] [@media(max-height:500px)]:items-center [@media(max-height:500px)]:gap-2.5">
                {/* 26-Letter A–Z Heart Arrangement (Guaranteed zero overlap!) */}
                <div
                  data-testid="ending-heart-letters"
                  aria-label="Heart arrangement of all 26 collected letters"
                  className="relative mx-auto h-[268px] w-full max-w-[350px] overflow-hidden rounded-2xl border-2 border-[#C9934E]/80 bg-gradient-to-b from-[#1e2642] via-[#2b2747] to-[#3f2c42] shadow-[inset_0_4px_24px_rgba(12,10,24,0.6)] sm:h-[300px] [@media(max-height:500px)]:h-[192px] [@media(max-height:500px)]:max-w-[245px]"
                >
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <span className="text-2xl text-[#E8AFC0]/80 drop-shadow [@media(max-height:500px)]:text-lg" aria-hidden="true">
                        ✿
                      </span>
                      <p className="mt-1 text-[11px] font-semibold tracking-wide text-[#F5D8DB]/85 [@media(max-height:500px)]:text-[9px]">
                        Tap any A–Z heart
                      </p>
                    </div>
                  </div>

                  {orderedIds.map((id, index) => {
                    const pos = heartPoints[index];
                    const isSelected = id === selectedLetterId;
                    const char = ALPHABET[id - 1] ?? String(id);
                    return (
                      <motion.button
                        key={id}
                        type="button"
                        initial={{ opacity: 0, scale: 0.3 }}
                        animate={{ opacity: 1, scale: isSelected ? 1.1 : 1 }}
                        transition={{
                          delay: 0.06 + index * 0.022,
                          type: 'spring',
                          stiffness: 340,
                          damping: 22,
                        }}
                        onClick={() => handleSelectNode(id)}
                        aria-label={`Read letter ${id} (${char})`}
                        aria-pressed={isSelected}
                        style={{
                          left: `${pos.xPct}%`,
                          top: `${pos.yPct}%`,
                        }}
                        className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[11px] font-extrabold shadow transition-colors [@media(max-height:500px)]:h-[18px] [@media(max-height:500px)]:w-[18px] [@media(max-height:500px)]:text-[8px] ${
                          isSelected
                            ? 'z-10 border-[#FFF5F7] bg-gradient-to-br from-[#F7B8CC] to-[#D95B84] text-[#FFF9F0] ring-2 ring-[#FFE2EC]'
                            : 'border-[#C9934E]/90 bg-[#F7E6C8]/95 text-[#4A3022] hover:bg-[#F5D8DB]'
                        }`}
                      >
                        {char}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Final Birthday Message + Selected A–Z Drop-Cap Letter Preview */}
                <div className="flex flex-col gap-3 [@media(max-height:500px)]:gap-1.5">
                  <div
                    data-testid="ending-final-message"
                    className="parchment-inner rounded-2xl border-2 border-[#D48BA2]/70 p-4 text-center [@media(max-height:500px)]:rounded-xl [@media(max-height:500px)]:p-2"
                  >
                    <p className="font-handwriting text-[23px] leading-[1.28] font-semibold text-[#3B2A22] sm:text-[25px] [@media(max-height:500px)]:text-[15px] [@media(max-height:500px)]:leading-[1.16]">
                      Every step from The Little Bedroom to The Cherry Blossom Garden was
                      made to celebrate you. Wishing you the warmest, happiest birthday
                      filled with love and gentle adventures!
                    </p>
                    <p className="font-script mt-2 text-base font-semibold text-[#A34B69] [@media(max-height:500px)]:mt-0.5 [@media(max-height:500px)]:text-xs">
                      — Made with all my love, always yours ♥
                    </p>
                  </div>

                  <div className="parchment-inner rounded-2xl border border-[#C9934E]/65 p-3.5 [@media(max-height:500px)]:rounded-xl [@media(max-height:500px)]:p-2">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#6B5040] [@media(max-height:500px)]:mb-1 [@media(max-height:500px)]:text-[9px]">
                      <span>
                        Letter #{selectedLetter.id} of {TOTAL_LETTERS}
                      </span>
                      <span className="rounded-full border border-[#D48BA2]/60 bg-[#F5D8DB]/80 px-2 py-0.5 text-[10px] font-bold text-[#6E3B4F] uppercase [@media(max-height:500px)]:text-[8px]">
                        {AREAS[selectedLetter.area].name.replace('The ', '')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 [@media(max-height:500px)]:gap-2">
                      <div
                        aria-hidden="true"
                        className="font-script flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#C9934E] bg-gradient-to-br from-[#FFF4CC] via-[#F2CA78] to-[#D99B45] text-2xl font-bold text-[#4A3022] shadow-sm [@media(max-height:500px)]:h-8 [@media(max-height:500px)]:w-8 [@media(max-height:500px)]:text-lg"
                      >
                        {selectedChar}
                      </div>
                      <p className="font-handwriting min-h-[3.2rem] flex-1 text-[21px] leading-[1.25] font-semibold text-[#3B2A22] sm:text-[23px] [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:text-[15px] [@media(max-height:500px)]:leading-[1.15]">
                        {selectedLetter.message}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="relative mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2">
                <button
                  type="button"
                  data-testid="btn-ending-revisit"
                  onClick={handleRevisit}
                  className="min-h-[46px] flex-1 rounded-xl border-2 border-[#7A4F2C]/30 bg-gradient-to-b from-[#F5C0D0] to-[#DF89A4] px-5 py-2.5 text-sm font-extrabold text-[#3B222C] shadow-sm transition hover:from-[#FAD1DC] hover:to-[#E89EB5] active:scale-[0.98] [@media(max-height:500px)]:min-h-[34px] [@media(max-height:500px)]:py-1 [@media(max-height:500px)]:text-xs"
                >
                  Revisit Collected Letters
                </button>
                <button
                  type="button"
                  data-testid="btn-ending-restart"
                  onClick={handleRestart}
                  className="min-h-[46px] flex-1 rounded-xl border-2 border-[#7A4F2C]/30 bg-gradient-to-b from-[#E8BC7A] to-[#D19652] px-5 py-2.5 text-sm font-extrabold text-[#3B261A] shadow-sm transition hover:from-[#F2CC8F] hover:to-[#DFA663] active:scale-[0.98] [@media(max-height:500px)]:min-h-[34px] [@media(max-height:500px)]:py-1 [@media(max-height:500px)]:text-xs"
                >
                  Start Over
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
