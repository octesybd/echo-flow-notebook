import { motion } from 'motion/react';

interface BootLoaderProps {
  onSkip: () => void;
}

const DECK_CARDS = [
  { color: '#D96B78', rotate: -14, x: -20, y: 10, delay: 0.05 },
  { color: '#9B7CE3', rotate: -7, x: -10, y: 5, delay: 0.12 },
  { color: '#5EA37A', rotate: 6, x: 11, y: 4, delay: 0.19 },
  { color: '#4F86E8', rotate: 13, x: 21, y: 10, delay: 0.26 },
  { color: '#E5A235', rotate: 0, x: 0, y: -4, delay: 0.34 },
];

export function BootLoader({ onSkip }: BootLoaderProps) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      onClick={onSkip}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0D10] text-[#F1F3F5] cursor-pointer select-none"
      role="status"
      aria-label="Loading EchoFlow"
    >
      {/* Subtle radial glow behind stack */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(229,162,53,0.45) 0%, rgba(79,134,232,0.22) 55%, transparent 75%)',
        }}
      />

      {/* Fanning stacked note cards */}
      <div className="relative h-28 w-28 flex items-center justify-center mb-8">
        {DECK_CARDS.map((card, index) => (
          <motion.div
            key={card.color}
            initial={{ opacity: 0, y: 28, rotate: 0, scale: 0.8 }}
            animate={{
              opacity: 1,
              y: card.y,
              x: card.x,
              rotate: card.rotate,
              scale: 1,
            }}
            transition={{
              delay: card.delay,
              duration: 0.55,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute h-20 w-16 rounded-xl border border-white/15 shadow-lg"
            style={{
              backgroundColor: card.color,
              zIndex: index + 1,
            }}
          >
            {index === DECK_CARDS.length - 1 && (
              <div className="flex flex-col gap-1.5 p-3 pt-4">
                <span className="h-1 w-8 rounded-full bg-[#1C160B]/55" />
                <span className="h-1 w-6 rounded-full bg-[#1C160B]/40" />
                <span className="h-1 w-9 rounded-full bg-[#1C160B]/30" />
                <span className="h-1 w-5 rounded-full bg-[#1C160B]/25" />
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Brand Wordmark */}
      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="text-3xl font-semibold tracking-tight text-white"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        EchoFlow
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.45 }}
        className="mt-2 text-xs tracking-wide text-[#9BA3B0]"
      >
        Powered by Octesy
      </motion.p>

      {/* Smooth horizontal progress track */}
      <div className="mt-7 h-0.5 w-40 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '0%' }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full bg-[#E5A235]"
        />
      </div>
    </motion.div>
  );
}
