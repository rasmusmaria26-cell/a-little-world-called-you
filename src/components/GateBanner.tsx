import { AnimatePresence, motion } from 'framer-motion';

export interface GateBannerProps {
  message: string | null;
}

export function GateBanner({ message }: GateBannerProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4 sm:top-18">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            data-testid="gate-banner"
            role="status"
            aria-live="polite"
            className="max-w-md rounded-2xl border-2 border-[#D9A86C] bg-[#E8CFA7]/95 px-4 py-2.5 text-center text-xs font-bold text-[#4A4039] shadow-lg backdrop-blur-sm sm:text-sm"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
