import { forwardRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { DotLottieReact } from '../lib/lottie'
import { shows } from '../data/concert'
import type { Poster as PosterData } from '../lib/posters'
import { passUrl } from '../lib/urls'

/** The shareable holographic concert poster (also exported to PNG). */
const Poster = forwardRef<HTMLDivElement, { poster: PosterData; animate?: boolean }>(function Poster({ poster, animate = true }, ref) {
  const show = shows.find((s) => s.id === poster.show_id) ?? shows[0]
  const joinUrl = passUrl()

  return (
    <div ref={ref} className={`w-full max-w-sm rounded-[28px] bg-gradient-to-br p-[2px] ${show.hue}`}>
      <div className="relative overflow-hidden rounded-[26px] bg-[#05030f] px-6 pb-6 pt-5 text-white">
        {/* Light + grid */}
        <div aria-hidden className={`absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-gradient-to-br opacity-40 blur-3xl ${show.hue}`} />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:28px_28px]" />

        <div className="relative flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.25em] text-white/60">
          <span className="font-display text-xs font-black tracking-tight text-white">HOLOSTAGE</span>
          <span>Holo-pass</span>
        </div>

        {/* Hologram */}
        <div className="relative mx-auto mt-2 w-48">
          <div aria-hidden className="absolute inset-x-6 bottom-1 h-6 rounded-[50%] bg-[radial-gradient(ellipse,rgba(94,242,255,0.7),transparent_70%)]" />
          <div className="[filter:drop-shadow(0_0_10px_#5ef2ff)] [mask-image:repeating-linear-gradient(black_0_3px,rgba(0,0,0,0.45)_3px_5px)]">
            <DotLottieReact src="/lottie/hologram-singer.json" loop autoplay={animate} className="aspect-[4/5] w-full" />
          </div>
        </div>

        <p className="relative text-center text-xs uppercase tracking-[0.3em] text-white/60">{show.format}</p>
        <h2 className="relative mt-1 text-center font-display text-3xl font-black leading-none">
          <span className={`bg-gradient-to-r bg-clip-text text-transparent ${show.hue}`}>{show.artist}</span>
        </h2>
        <p className="relative mt-1 text-center text-sm text-white/70">{show.title}</p>

        <div className="relative mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/50">This holo-pass belongs to</p>
          <p className="mt-1 truncate font-display text-xl font-bold">{poster.name}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-dashed border-white/15 pt-3 text-[10px] uppercase tracking-wider text-white/50">
            <div>
              Date<span className="mt-0.5 block font-display text-sm font-bold text-white">{show.date}</span>
            </div>
            <div>
              City<span className="mt-0.5 block truncate font-display text-sm font-bold text-white">{show.city}</span>
            </div>
            <div>
              Seat<span className="mt-0.5 block font-display text-sm font-bold text-white">{poster.seat}</span>
            </div>
          </div>
        </div>

        <div className="relative mt-4 flex items-center gap-3">
          <div className="rounded-lg bg-white p-1.5">
            <QRCodeSVG value={joinUrl} size={56} bgColor="#ffffff" fgColor="#05030f" />
          </div>
          <p className="text-xs leading-snug text-white/60">
            Scan to get <span className="text-white">your own</span> holo-pass
            <span className="mt-0.5 block text-[10px] text-white/40">{show.venue}</span>
          </p>
        </div>
      </div>
    </div>
  )
})

export default Poster
