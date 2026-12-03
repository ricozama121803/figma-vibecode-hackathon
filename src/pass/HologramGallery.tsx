import { useMemo, useState } from 'react'
import { DotLottieReact } from '../lib/lottie'
import { generateHologram } from '../lib/hologram'
import { shows } from '../data/concert'

/** Hidden /holograms page: a wall of procedurally generated singers. Every fan's pass gets one of these. */
export default function HologramGallery() {
  const [batch, setBatch] = useState(() => crypto.randomUUID())
  const seeds = useMemo(() => Array.from({ length: 8 }, (_, i) => `${batch}-${i}`), [batch])

  return (
    <main className="min-h-dvh bg-[#05030f] px-5 py-10 font-inter text-white">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5ef2ff]">Procedural performers</p>
            <h1 className="mt-2 font-display text-3xl font-black md:text-4xl">Every holo-pass gets its own hologram</h1>
          </div>
          <button
            type="button"
            onClick={() => setBatch(crypto.randomUUID())}
            className="cursor-pointer rounded-full bg-[linear-gradient(100deg,#5ef2ff,#a78bfa,#ff4fd8)] px-6 py-3 text-sm font-bold text-[#05030f] active:scale-[0.98]"
          >
            Shuffle ↻
          </button>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {seeds.map((seed, i) => {
            const show = shows[i % shows.length]
            const { json, meta } = generateHologram(seed, show.setlist)
            return (
              <li key={seed} className="rounded-3xl border border-white/10 bg-white/[0.03] p-3">
                <div className="[mask-image:repeating-linear-gradient(black_0_3px,rgba(0,0,0,0.45)_3px_5px)]" style={{ filter: `drop-shadow(0 0 10px ${meta.color})` }}>
                  <DotLottieReact data={json} loop autoplay className="aspect-[4/5] w-full" />
                </div>
                <p className="mt-2 font-display text-sm font-bold">#{meta.number} · {meta.palette}</p>
                <p className="text-xs text-white/50">
                  {meta.hair} · {meta.outfit} · {meta.bpm} bpm
                </p>
                <p className="truncate text-xs text-white/70">♪ {meta.song}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </main>
  )
}
