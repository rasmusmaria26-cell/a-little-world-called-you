import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import { LETTERS, getLetterById } from '../data/letters.ts';
import { AREAS, TOTAL_LETTERS } from '../shared/areas.ts';

export interface MemoryJournalProps {
  open: boolean;
  collectedLetterIds: number[];
  onClose: () => void;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function MemoryJournal({ open, collectedLetterIds, onClose }: MemoryJournalProps) {
  const collectedSet = useMemo(() => new Set(collectedLetterIds), [collectedLetterIds]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedLetter =
    selectedId !== null && collectedSet.has(selectedId)
      ? getLetterById(selectedId)
      : undefined;
  const selectedChar = selectedLetter
    ? (ALPHABET[selectedLetter.id - 1] ?? String(selectedLetter.id))
    : '';

  const handleClose = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onClose();
  };

  const handleSelect = (id: number) => {
    if (!collectedSet.has(id)) return;
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    setSelectedId(id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="journal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          data-testid="memory-journal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="journal-title"
          className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#1f1930]/72 p-3 backdrop-blur-[3px] sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="parchment-card relative my-auto w-full max-w-lg rounded-3xl border-[3px] border-[#C9934E] p-5 text-[#4A382E] sm:p-6"
          >
            <div className="pointer-events-none absolute inset-2 rounded-[18px] border border-[#D48BA2]/65" />

            <div className="relative flex items-center justify-between gap-2">
              <div>
                <h2 id="journal-title" className="font-script text-2xl font-bold text-[#4A2E28] sm:text-3xl">
                  A–Z Memory Journal
                </h2>
                <p className="text-xs font-semibold text-[#6B5040]">
                  {collectedSet.size} of {TOTAL_LETTERS} letters discovered
                </p>
              </div>
              <button
                type="button"
                data-testid="btn-close-journal"
                onClick={handleClose}
                className="min-h-[38px] rounded-xl border-2 border-[#7A4F2C]/25 bg-gradient-to-b from-[#F5C0D0] to-[#DF89A4] px-4 py-1.5 text-xs font-extrabold text-[#3B222C] shadow-sm transition hover:from-[#FAD1DC] hover:to-[#E89EB5] active:scale-[0.97] sm:text-sm"
              >
                Close
              </button>
            </div>

            {/* A–Z Letter Grid */}
            <div className="relative mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-9 sm:gap-2">
              {LETTERS.map((letter) => {
                const unlocked = collectedSet.has(letter.id);
                const isSelected = selectedLetter?.id === letter.id;
                const char = ALPHABET[letter.id - 1] ?? String(letter.id);

                return (
                  <button
                    key={letter.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleSelect(letter.id)}
                    aria-label={
                      unlocked
                        ? `Read letter ${letter.id} (${char})`
                        : `Locked letter ${letter.id}`
                    }
                    className={`flex h-9 items-center justify-center rounded-xl border text-xs font-extrabold transition ${
                      !unlocked
                        ? 'cursor-not-allowed border-[#4A382E]/15 bg-[#4A382E]/10 text-[#4A382E]/35'
                        : isSelected
                          ? 'border-[#FFF5F7] bg-gradient-to-br from-[#F7B8CC] to-[#D95B84] text-[#FFF9F0] shadow-sm ring-2 ring-[#FFE2EC]'
                          : 'border-[#C9934E]/80 bg-[#FFF8EE] text-[#4A3022] hover:bg-[#F5D8DB]'
                    }`}
                  >
                    {unlocked ? char : '?'}
                  </button>
                );
              })}
            </div>

            {/* Selected Letter Preview with Golden Drop-Cap */}
            <div className="parchment-inner relative mt-4 rounded-2xl border border-[#C9934E]/60 p-4">
              {selectedLetter ? (
                <>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#6B5040]">
                    <span>Letter #{selectedLetter.id} of {TOTAL_LETTERS}</span>
                    <span className="rounded-full border border-[#D48BA2]/60 bg-[#F5D8DB]/80 px-2 py-0.5 text-[10px] font-bold text-[#6E3B4F] uppercase">
                      {AREAS[selectedLetter.area].name.replace('The ', '')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="font-script flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#C9934E] bg-gradient-to-br from-[#FFF4CC] via-[#F2CA78] to-[#D99B45] text-2xl font-bold text-[#4A3022] shadow-sm"
                    >
                      {selectedChar}
                    </div>
                    <p className="font-handwriting flex-1 text-[23px] leading-[1.28] font-semibold text-[#3B2A22] sm:text-[26px]">
                      {selectedLetter.message}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-center text-xs font-medium text-[#6B5040] sm:text-sm">
                  {collectedSet.size > 0
                    ? 'Tap any unlocked letter above to re-read your note.'
                    : 'Explore the world to collect your first letter!'}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
