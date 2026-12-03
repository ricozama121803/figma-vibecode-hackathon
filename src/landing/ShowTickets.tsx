import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import Parallax from './Parallax'
import { shows } from '../data/concert'

/** Upcoming shows as holographic tickets. "Get tickets" reserves a seat (mock). */
export default function ShowTickets({ onReserve }: { onReserve: (artist: string) => void }) {
  const still = useReducedMotion() ?? false
  const [reserved, setReserved] = useState<Set<string>>(new Set())

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {shows.map((s, i) => {
        const isReserved = reserved.has(s.id)
        return (
          <Parallax key={s.id} speed={[0.4, 1.4, 0.8, 1.8][i % 4]} rotate={[-2, 2, -1.5, 1.5][i % 4]}>
          <motion.article
            initial={{ opacity: 0, y: still ? 0 : 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.4, ease: 'easeOut', delay: i * 0.06 }}
            whileHover={still ? undefined : { y: -6 }}
            className={`group rounded-3xl bg-gradient-to-br p-px ${s.hue}`}
          >
            <div className="flex h-full flex-col overflow-hidden rounded-[23px] bg-[#0a0718]">
              {/* Poster */}
              <div className={`relative h-36 overflow-hidden bg-gradient-to-br ${s.hue}`}>
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.18)_0_2px,transparent_2px_4px)]" />
                <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.45)_45%,transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="absolute left-4 top-4 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest backdrop-blur">
                  {s.format}
                </span>
                <span className="absolute bottom-3 right-4 font-display text-3xl font-black text-black/70">{s.date}</span>
              </div>

              {/* Ticket body with a perforated edge */}
              <div className="relative flex flex-1 flex-col p-5">
                <div aria-hidden className="absolute -top-px left-4 right-4 border-t-2 border-dashed border-white/15" />
                <h3 className="font-display text-lg font-bold leading-tight">{s.artist}</h3>
                <p className="text-sm text-white/60">{s.title}</p>
                <p className="mt-3 text-xs uppercase tracking-wider text-white/45">
                  {s.venue} · {s.city}
                </p>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-white/50">
                    <span>{s.soldPct}% sold</span>
                    {s.soldPct > 85 && <span className="text-[#ff4fd8]">Almost gone</span>}
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full origin-left bg-gradient-to-r ${s.hue}`} style={{ transform: `scaleX(${s.soldPct / 100})` }} />
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between pt-5">
                  <span className="font-display text-xl font-bold">${s.price}</span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      if (isReserved) return
                      setReserved((r) => new Set(r).add(s.id))
                      onReserve(s.artist)
                    }}
                    className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5ef2ff] ${
                      isReserved ? 'bg-[#34d399]/15 text-[#34d399]' : 'bg-white text-[#0a0718] hover:bg-[#5ef2ff]'
                    }`}
                  >
                    {isReserved ? 'Reserved ✓' : 'Get tickets'}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.article>
          </Parallax>
        )
      })}
    </div>
  )
}
