import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { reactions } from '../data/concert'

type Floater = { id: number; emoji: string; x: number; mine: boolean }

/**
 * The hero stage: a hologram singer projected from a floor emitter, with a volumetric light cone,
 * scanlines, flicker, and live audience reactions floating up. Tap a reaction to send your own.
 */
export default function HologramStage() {
  const still = useReducedMotion() ?? false
  const [floaters, setFloaters] = useState<Floater[]>([])
  const nextId = useRef(0)

  function spawn(emoji: string, mine = false) {
    const id = nextId.current++
    const x = mine ? 40 + Math.random() * 20 : 10 + Math.random() * 80
    setFloaters((f) => [...f.slice(-24), { id, emoji, x, mine }])
  }

  // Ambient reactions from the "crowd" so the stage feels live.
  useEffect(() => {
    if (still) return
    const t = setInterval(() => spawn(reactions[Math.floor(Math.random() * reactions.length)]), 700)
    return () => clearInterval(t)
  }, [still])

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="relative h-[420px] sm:h-[500px]">
        {/* Back glow */}
        <div aria-hidden className="absolute left-1/2 top-[30%] size-72 -translate-x-1/2 rounded-full bg-[#8b5cf6]/30 blur-[90px]" />

        {/* Volumetric light cone from the floor emitter */}
        <motion.div
          aria-hidden
          className="absolute bottom-[54px] left-1/2 h-[85%] w-[90%] -translate-x-1/2 bg-[linear-gradient(to_top,rgba(94,242,255,0.55),rgba(139,92,246,0.18)_55%,transparent)] blur-[6px] [clip-path:polygon(44%_100%,56%_100%,100%_0,0_0)]"
          animate={still ? undefined : { opacity: [0.75, 1, 0.85, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Hologram singer */}
        <motion.div
          className="absolute bottom-[70px] left-[21%] w-[58%]"
          animate={still ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.svg
            viewBox="0 0 200 340"
            role="img"
            aria-label="Hologram singer performing"
            className="w-full [filter:drop-shadow(0_0_12px_#5ef2ff)_drop-shadow(0_0_30px_rgba(255,79,216,0.5))] [mask-image:repeating-linear-gradient(black_0_3px,rgba(0,0,0,0.45)_3px_5px)]"
            animate={still ? undefined : { opacity: [0.92, 0.75, 0.95, 0.88, 0.95] }}
            transition={{ duration: 2.2, repeat: Infinity, times: [0, 0.1, 0.15, 0.6, 1] }}
          >
            <defs>
              <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5ef2ff" />
                <stop offset="50%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#ff4fd8" />
              </linearGradient>
            </defs>
            <g fill="url(#holo)" stroke="url(#holo)" strokeLinecap="round" strokeLinejoin="round">
              {/* Hair + head */}
              <path d="M74 58 C 70 24, 130 16, 128 58 C 132 80, 138 96, 140 108 L 118 96 Z" opacity="0.7" />
              <circle cx="100" cy="58" r="25" />
              {/* Dress */}
              <path d="M80 98 Q100 90 120 98 L116 190 Q136 255 150 330 L50 330 Q64 255 84 190 Z" opacity="0.9" />
              {/* Raised arm holding the mic */}
              <path d="M82 104 L60 84 L74 56" fill="none" strokeWidth="11" />
              <path d="M76 52 L86 40" fill="none" strokeWidth="5" />
              <circle cx="88" cy="37" r="6" />
              {/* Other arm reaching to the crowd */}
              <path d="M118 104 L150 128 L176 112" fill="none" strokeWidth="11" />
            </g>
          </motion.svg>
        </motion.div>

        {/* Floor emitter: glowing disc + rotating ring */}
        <div aria-hidden className="absolute bottom-6 left-1/2 h-16 w-[88%] -translate-x-1/2 [perspective:400px]">
          <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(ellipse,rgba(94,242,255,0.6),rgba(139,92,246,0.25)_50%,transparent_70%)]" />
          <div className="absolute inset-0 [transform:rotateX(72deg)]">
            <div className="absolute inset-x-[8%] top-1/2 aspect-square -translate-y-1/2">
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-dashed border-[#5ef2ff]/70"
                animate={still ? undefined : { rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
              />
            </div>
          </div>
        </div>

        {/* Floating reactions */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <AnimatePresence>
            {floaters.map((f) => (
              <motion.span
                key={f.id}
                className={`absolute bottom-16 ${f.mine ? 'text-4xl' : 'text-2xl'}`}
                style={{ left: `${f.x}%` }}
                initial={{ opacity: 0, y: 0, scale: 0.6 }}
                animate={{ opacity: [0, 1, 1, 0], y: -340, scale: f.mine ? 1.2 : 1, x: [0, 12, -10, 6] }}
                transition={{ duration: 2.6, ease: 'easeOut' }}
                onAnimationComplete={() => setFloaters((all) => all.filter((x) => x.id !== f.id))}
              >
                {f.emoji}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Reaction bar */}
      <div className="relative mx-auto -mt-2 flex w-fit items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1.5 backdrop-blur-md">
        <span className="px-2 text-[11px] font-semibold uppercase tracking-widest text-white/50">React</span>
        {reactions.map((r) => (
          <motion.button
            key={r}
            type="button"
            aria-label={`Send ${r} reaction`}
            onClick={() => spawn(r, true)}
            whileHover={still ? undefined : { scale: 1.15, y: -2 }}
            whileTap={{ scale: 0.85 }}
            className="grid size-10 cursor-pointer place-items-center rounded-full text-xl transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#5ef2ff]"
          >
            {r}
          </motion.button>
        ))}
      </div>
    </div>
  )
}
