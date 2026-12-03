import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { hasBackend } from '../lib/supabase'
import { recentPosters, subscribePosters, type Poster } from '../lib/posters'
import { shows } from '../data/concert'
import { passUrl } from '../lib/urls'
import Parallax from './Parallax'

/** Landing section: scan the QR to claim a holo-pass. Shows a realtime wall of fans who just joined. */
export default function HoloPass() {
  const still = useReducedMotion() ?? false
  const [fans, setFans] = useState<Poster[]>([])
  const [total, setTotal] = useState(0)

  useEffect(() => {
    recentPosters(8).then(({ posters, total }) => {
      setFans(posters)
      setTotal(total)
    })
    return subscribePosters((p) => {
      setFans((f) => [p, ...f.filter((x) => x.id !== p.id)].slice(0, 8))
      setTotal((t) => t + 1)
    })
  }, [])

  return (
    <section id="pass" className="relative z-10 mx-auto max-w-6xl px-5 py-16 md:px-8">
      <div className="grid items-center gap-10 rounded-[32px] border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md md:grid-cols-[auto_1fr] md:p-10">
        {/* QR */}
        <Parallax speed={-1.2} rotate={-3} className="mx-auto">
        <div>
          <div className="relative rounded-3xl bg-[linear-gradient(135deg,#5ef2ff,#a78bfa,#ff4fd8)] p-[3px] shadow-[0_0_50px_rgba(167,139,250,0.35)]">
            <div className="rounded-[21px] bg-white p-4">
              <QRCodeSVG value={passUrl()} size={200} fgColor="#05030f" bgColor="#ffffff" level="M" />
            </div>
            {!still && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-x-3 top-3 h-1 rounded-full bg-[#5ef2ff] shadow-[0_0_16px_#5ef2ff]"
                animate={{ y: [0, 214, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </div>
          <p className="mt-3 text-center text-xs text-white/50">
            or{' '}
            <a href="/pass" className="text-[#5ef2ff] underline underline-offset-2">
              open on this device
            </a>
          </p>
        </div>
        </Parallax>

        {/* Copy + live wall */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5ef2ff]">Scan with your phone</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight md:text-4xl">
            Claim your{' '}
            <span className="bg-[linear-gradient(100deg,#5ef2ff,#a78bfa_45%,#ff4fd8)] bg-clip-text text-transparent">holo-pass</span>
          </h2>
          <p className="mt-3 max-w-md text-white/60">
            Get a personal holographic concert poster with your name and seat, then share it to your story in one tap.
          </p>

          <div className="mt-6 flex items-center gap-2 text-sm">
            <span className="size-2 animate-pulse rounded-full bg-[#34d399] motion-reduce:animate-none" />
            <span className="font-display font-bold tabular-nums">{total.toLocaleString()}</span>
            <span className="text-white/50">{total === 1 ? 'fan has' : 'fans have'} a pass {hasBackend ? '· updating live' : '(offline demo)'}</span>
          </div>

          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Fans who just joined">
            <AnimatePresence initial={false}>
              {fans.map((f) => {
                const show = shows.find((s) => s.id === f.show_id) ?? shows[0]
                return (
                  <motion.li
                    key={f.id}
                    layout={!still}
                    initial={{ opacity: 0, scale: still ? 1 : 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', duration: 0.4, bounce: 0.3 }}
                  >
                    <a href={`/p/${f.id}`} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-sm transition-colors hover:border-white/30">
                      <span className={`grid size-6 place-items-center rounded-full bg-gradient-to-br text-[10px] font-bold text-[#05030f] ${show.hue}`}>
                        {f.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="max-w-[10rem] truncate">{f.name}</span>
                      <span className="text-xs text-white/40">→ {show.artist}</span>
                    </a>
                  </motion.li>
                )
              })}
            </AnimatePresence>
            {fans.length === 0 && <li className="text-sm text-white/40">Be the first to scan in.</li>}
          </ul>
        </div>
      </div>
    </section>
  )
}
