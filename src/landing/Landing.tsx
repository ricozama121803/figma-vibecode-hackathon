import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import HologramStage from './HologramStage'
import EncoreVote from './EncoreVote'
import ShowTickets from './ShowTickets'
import HoloPass from './HoloPass'
import Parallax from './Parallax'
import { features } from '../data/concert'

const holoText = 'bg-[linear-gradient(100deg,#5ef2ff,#a78bfa_40%,#ff4fd8_70%,#ffd36e)] bg-clip-text text-transparent'

function FeatureIcon({ name }: { name: (typeof features)[number]['icon'] }) {
  const paths = {
    stage: 'M12 3v4m-6 2 2 2m10-2-2 2M5 21h14M8 21l1.5-8h5L16 21M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    vote: 'M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z',
    merch: 'M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3c0 1.5-1.8 3-4 3S8 5.5 8 4Z',
  }
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

/** Landing page for HOLOSTAGE, a holographic concert platform (theme: "Holographic Concert"). */
export default function Landing() {
  const still = useReducedMotion() ?? false
  // Hero parallax: text drifts up, the stage sinks and shrinks, lights move slowest.
  const { scrollY } = useScroll()
  const heroTextY = useTransform(scrollY, [0, 700], still ? [0, 0] : [0, -120])
  const heroTextOpacity = useTransform(scrollY, [0, 500], still ? [1, 1] : [1, 0.2])
  const stageY = useTransform(scrollY, [0, 700], still ? [0, 0] : [0, 160])
  const stageScale = useTransform(scrollY, [0, 700], still ? [1, 1] : [1, 0.85])
  const lightsY = useTransform(scrollY, [0, 3000], still ? [0, 0] : [0, 600])
  const [watching, setWatching] = useState(12481)
  const [toast, setToast] = useState<string | null>(null)

  // Live viewer count drifts up and down.
  useEffect(() => {
    const t = setInterval(() => setWatching((w) => w + Math.floor(Math.random() * 41) - 12), 1500)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: still ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const, delay },
  })

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#05030f] font-inter text-white">
      {/* Ambient stage lights */}
      <motion.div aria-hidden style={{ y: lightsY }} className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute -left-40 -top-40 size-[36rem] rounded-full bg-[#5ef2ff]/15 blur-[120px]"
          animate={still ? undefined : { x: [0, 80, 0], y: [0, 40, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -right-40 top-20 size-[32rem] rounded-full bg-[#ff4fd8]/15 blur-[120px]"
          animate={still ? undefined : { x: [0, -60, 0], y: [0, 60, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      </motion.div>

      {/* Nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <a href="#" className="flex items-center gap-2 font-display text-lg font-black tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-[linear-gradient(135deg,#5ef2ff,#a78bfa,#ff4fd8)] text-sm text-[#05030f]">H</span>
          HOLOSTAGE
        </a>
        <nav className="hidden items-center gap-7 text-sm text-white/60 md:flex">
          {['Shows', 'Live', 'Pass', 'Artists'].map((l) => (
            <a key={l} href={l === 'Live' ? '/concert' : `#${l.toLowerCase()}`} className="transition-colors hover:text-white">
              {l}
            </a>
          ))}
        </nav>
        <a href="#shows" className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold transition-colors hover:border-[#5ef2ff] hover:text-[#5ef2ff]">
          Get tickets
        </a>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-6 px-5 pb-16 pt-6 md:grid-cols-[1.1fr_1fr] md:px-8 md:pt-12">
        <motion.div style={{ y: heroTextY, opacity: heroTextOpacity }}>
          <motion.p {...rise(0)} className="inline-flex items-center gap-2 rounded-full border border-[#ff4fd8]/40 bg-[#ff4fd8]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#ff8be6]">
            <span className="size-2 animate-pulse rounded-full bg-[#ff4fd8] motion-reduce:animate-none" />
            Live now · <span className="tabular-nums">{watching.toLocaleString()}</span> watching
          </motion.p>
          <motion.h1 {...rise(0.06)} className="mt-6 font-display text-[clamp(2.6rem,7vw,5rem)] font-black leading-[0.98] tracking-tight">
            Live music,
            <br />
            <span className={holoText}>beyond the stage.</span>
          </motion.h1>
          <motion.p {...rise(0.12)} className="mt-6 max-w-md text-base leading-relaxed text-white/65 md:text-lg">
            Hologram singers, volumetric stages and light shows you can steer. Front row from anywhere, or in the room with a crowd of thousands.
          </motion.p>
          <motion.div {...rise(0.18)} className="mt-8 flex flex-wrap gap-3">
            <a
              href="#shows"
              className="rounded-full bg-[linear-gradient(100deg,#5ef2ff,#a78bfa,#ff4fd8)] px-6 py-3.5 text-sm font-bold text-[#05030f] shadow-[0_0_30px_rgba(167,139,250,0.5)] transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5ef2ff]"
            >
              Find a show
            </a>
            <a
              href="/concert"
              className="rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold backdrop-blur transition-colors hover:border-white/40"
            >
              ▶ Join the live venue
            </a>
          </motion.div>
          <motion.dl {...rise(0.24)} className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6">
            {[
              ['120+', 'holo artists'],
              ['38', 'cities'],
              ['4.9★', 'fan rating'],
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-2xl font-bold">{n}</dd>
                <dd className="text-xs text-white/50">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div style={{ y: stageY, scale: stageScale }}>
          <motion.div {...rise(0.1)} id="live">
            <HologramStage />
          </motion.div>
        </motion.div>
      </section>

      {/* Features + live vote */}
      <section id="artists" className="relative z-10 mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5ef2ff]">The experience</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight md:text-4xl">
            Not a stream. <span className={holoText}>A show you’re part of.</span>
          </h2>
          <ul className="mt-8 grid gap-5">
            {features.map((f, i) => (
              <Parallax key={f.title} speed={0.4 + i * 0.35}>
              <li className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5 text-[#5ef2ff]">
                  <FeatureIcon name={f.icon} />
                </span>
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{f.body}</p>
                </div>
              </li>
              </Parallax>
            ))}
          </ul>
        </div>
        <Parallax speed={1.3} rotate={1.5}>
          <EncoreVote />
        </Parallax>
      </section>

      <HoloPass />

      {/* Shows */}
      <section id="shows" className="relative z-10 mx-auto max-w-6xl px-5 py-16 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff4fd8]">Upcoming</p>
            <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">Shows in light</h2>
          </div>
          <a href="#shows" className="text-sm text-white/60 transition-colors hover:text-white">View all 48 shows →</a>
        </div>
        <div className="mt-8">
          <ShowTickets onReserve={(artist) => setToast(`Seat reserved for ${artist}`)} />
        </div>
      </section>

      {/* Footer CTA */}
      <footer id="holo-merch" className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-8 md:px-8">
        <div className="rounded-3xl bg-[linear-gradient(120deg,#5ef2ff,#a78bfa,#ff4fd8)] p-px">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[23px] bg-[#0a0718] p-8 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold">The next drop goes live at the beat.</h2>
              <p className="mt-2 text-sm text-white/60">Get show alerts and first access to holo-merch.</p>
            </div>
            <button
              type="button"
              onClick={() => setToast('You’re on the list ✨')}
              className="cursor-pointer rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0a0718] transition-colors hover:bg-[#5ef2ff]"
            >
              Notify me
            </button>
          </div>
        </div>
        <p className="mt-10 text-center text-xs text-white/30">© 2026 HOLOSTAGE · All performers are holograms. The goosebumps are real.</p>
      </footer>

      {/* Toast */}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: still ? 0 : 16, scale: still ? 1 : 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: still ? 0 : 10 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
              className="rounded-full border border-[#5ef2ff]/40 bg-[#0a0718]/90 px-5 py-3 text-sm font-semibold shadow-[0_0_30px_rgba(94,242,255,0.3)] backdrop-blur"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
