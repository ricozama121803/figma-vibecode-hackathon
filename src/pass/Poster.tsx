import { forwardRef, useMemo } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'motion/react'
import { DotLottieReact } from '../lib/lottie'
import { shows } from '../data/concert'
import type { Poster as PosterData } from '../lib/posters'
import { passUrl } from '../lib/urls'
import { generateHologram, type Blob } from '../lib/hologram'

/** Thermal-map style blob fills: rings of mint → lavender → coral, and dark olive/black cores. */
const BLOB_FILL: Record<Blob['kind'], string> = {
  hot: 'radial-gradient(closest-side, #f4fffb 0%, #9ff0e6 25%, #b9a6ff 55%, #ff6b5b 80%, transparent 100%)',
  cool: 'radial-gradient(closest-side, #9ff0e6 0%, #c9bdff 50%, #ff8a73 78%, transparent 100%)',
  dark: 'radial-gradient(closest-side, #0b0f08 0%, #24361a 35%, #3f6b2a 55%, #ff6b5b 80%, transparent 100%)',
}

/** The shareable holo-pass poster (also exported to PNG). Liquid gradient + grain + heavy italic type. */
const Poster = forwardRef<HTMLDivElement, { poster: PosterData; animate?: boolean }>(function Poster({ poster, animate = true }, ref) {
  const show = shows.find((s) => s.id === poster.show_id) ?? shows[0]
  const joinUrl = passUrl()
  // One-of-a-kind hologram + background, generated from this poster's id (same id => same poster).
  const holo = useMemo(() => generateHologram(poster.id, show.setlist), [poster.id, show.setlist])

  return (
    <div ref={ref} className="relative w-full max-w-sm overflow-hidden rounded-[28px] bg-[#cfc4ff] text-[#0b0b0b] shadow-[0_30px_80px_rgba(185,166,255,0.35)]">
      {/* Liquid thermal background, unique per pass */}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(160deg,#a8f2e8,#cfc4ff_45%,#ffb3a3)]" />
      <div aria-hidden className="absolute inset-0 blur-[14px] saturate-[1.2]">
        {holo.meta.blobs.map((b, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w * 1.4}%`, height: `${b.h}%`, background: BLOB_FILL[b.kind], rotate: b.r }}
            animate={animate ? { x: [0, i % 2 ? 14 : -14, 0], y: [0, i % 3 ? -10 : 10, 0] } : undefined}
            transition={{ duration: 9 + i, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>
      <div aria-hidden className="grain absolute inset-0 opacity-60 mix-blend-multiply" />

      <div className="relative px-5 pb-5 pt-4">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em]">
          <span className="wrapped-type text-base normal-case tracking-tight [text-shadow:none]">HOLOSTAGE</span>
          <span className="rounded-full bg-black px-2 py-0.5 text-white">Hologram #{holo.meta.number}</span>
        </div>

        <h2 className="wrapped-type mt-2 text-center text-[3.4rem] uppercase leading-[0.85]">
          2026
          <br />
          Holopass
        </h2>

        {/* Hologram in a dark "core" so the glow pops */}
        <div className="relative mx-auto mt-1 w-44">
          <div aria-hidden className="absolute inset-x-[-18%] inset-y-[2%] rounded-[50%] bg-[radial-gradient(closest-side,#05060a_55%,rgba(36,54,26,0.9)_75%,transparent)]" />
          <motion.div
            className="relative [mask-image:repeating-linear-gradient(black_0_3px,rgba(0,0,0,0.45)_3px_5px)]"
            style={{ filter: `drop-shadow(0 0 10px ${holo.meta.color})` }}
            // Clip-path wipe (not scale) so the Lottie canvas keeps its real size.
            initial={animate ? { opacity: 0, clipPath: 'inset(100% 0% 0% 0%)' } : false}
            animate={{ opacity: [0, 1, 0.4, 1], clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ duration: 0.7, delay: 0.35, ease: 'easeOut' }}
          >
            <DotLottieReact data={holo.json} loop autoplay={animate} className="aspect-[4/5] w-full" />
          </motion.div>
        </div>

        <p className="mt-1 text-center text-[10px] font-bold uppercase tracking-[0.25em]">{show.format}</p>
        <p className="wrapped-type text-center text-3xl uppercase leading-none">{show.artist}</p>

        {/* Stats, Wrapped-style */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] font-bold uppercase tracking-[0.15em]">
          <div className="col-span-2 rounded-2xl bg-black px-4 py-3 text-white">
            <span className="text-white/60">This pass belongs to</span>
            <span className="wrapped-type mt-0.5 block truncate text-2xl normal-case tracking-normal [text-shadow:1.5px_1.5px_0_#ff7aa8]">{poster.name}</span>
          </div>
          <div className="col-span-2 rounded-2xl bg-white/55 px-4 py-2.5 backdrop-blur-sm">
            Your song
            <span className="wrapped-type mt-0.5 block truncate text-xl normal-case tracking-normal">“{holo.meta.song}”</span>
            <span className="font-semibold normal-case tracking-normal text-black/60">
              {holo.meta.bpm} bpm · {holo.meta.palette} hologram
            </span>
          </div>
          {[
            ['Date', show.date],
            ['Seat', poster.seat],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white/55 px-4 py-2.5 backdrop-blur-sm">
              {k}
              <span className="wrapped-type mt-0.5 block text-xl tracking-normal">{v}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/55 p-2 backdrop-blur-sm">
          <div className="rounded-lg bg-white p-1">
            <QRCodeSVG value={joinUrl} size={48} bgColor="#ffffff" fgColor="#0b0b0b" />
          </div>
          <p className="text-[11px] font-semibold leading-snug">
            Scan for <span className="font-black">your own</span> holo-pass
            <span className="block text-[10px] font-medium text-black/60">
              {show.venue} · {show.city}
            </span>
          </p>
        </div>
      </div>
    </div>
  )
})

export default Poster
