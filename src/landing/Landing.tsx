import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import HologramStage from './HologramStage'
import EncoreVote from './EncoreVote'
import ShowTickets from './ShowTickets'
import HoloPass from './HoloPass'
import Parallax from './Parallax'
import { features } from '../data/concert'

// Liquid palette (from the Figma Make "Reverb" design), applied to HOLOSTAGE.
const C = { ink: '#161616', aqua: '#9aece6', coral: '#ff7168', lilac: '#c6adff', olive: '#53663c', cream: '#efffdc', acid: '#d7ff54', paper: '#e8f2eb' }

function Arrow({ className = 'w-4' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M5 12h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WaveLogo() {
  return (
    <span aria-hidden className="grid size-9 place-content-center gap-[3px] rounded-full bg-[#161616]">
      {[5, 0, -5].map((r) => (
        <i key={r} className="block h-0.5 w-[17px] rounded-full bg-[#e8f4ee]" style={{ transform: `rotate(${r}deg)` }} />
      ))}
    </span>
  )
}

function FeatureIcon({ name }: { name: (typeof features)[number]['icon'] }) {
  const paths = {
    stage: 'M12 3v4m-6 2 2 2m10-2-2 2M5 21h14M8 21l1.5-8h5L16 21M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    vote: 'M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z',
    merch: 'M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3c0 1.5-1.8 3-4 3S8 5.5 8 4Z',
  }
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

function SectionIndex({ n, label, dark = false }: { n: string; label: string; dark?: boolean }) {
  return (
    <div className={`flex justify-between border-t pt-3 text-[0.6rem] font-semibold uppercase tracking-[0.1em] ${dark ? 'border-white/20 text-white/50' : 'border-black/25 text-black/55'}`}>
      <span>{n} / 05</span>
      <span>{label}</span>
    </div>
  )
}

/** Landing page for HOLOSTAGE, a holographic concert platform (theme: "Holographic Concert"). */
export default function Landing() {
  const still = useReducedMotion() ?? false
  // Hero parallax: headline drifts up, stamp spins/sinks, liquid moves slowest.
  const { scrollY } = useScroll()
  const heroTextY = useTransform(scrollY, [0, 700], still ? [0, 0] : [0, -140])
  const heroTextOpacity = useTransform(scrollY, [0, 600], still ? [1, 1] : [1, 0.15])
  const stampY = useTransform(scrollY, [0, 700], still ? [0, 0] : [0, 200])
  const stampRotate = useTransform(scrollY, [0, 700], still ? [10, 10] : [10, 120])
  const liquidY = useTransform(scrollY, [0, 900], still ? [0, 0] : [0, 260])
  const [watching, setWatching] = useState(12481)
  const [toast, setToast] = useState<string | null>(null)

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
    initial: { opacity: 0, y: still ? 0 : 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const, delay },
  })

  const stats = [
    { n: '120+', l: 'holo artists', bg: C.coral, fg: C.ink },
    { n: `${(watching / 1000).toFixed(1)}K`, l: 'watching right now', bg: C.aqua, fg: C.ink },
    { n: '38', l: 'cities in light', bg: C.lilac, fg: C.ink },
    { n: '∞', l: 'encores', bg: C.olive, fg: '#fff' },
  ]

  return (
    <div className="overflow-x-hidden bg-[#161616] font-dm text-[#161616] antialiased">
      {/* ── 01 Hero: liquid field ── */}
      <section className="relative isolate min-h-svh overflow-hidden pb-24">
        <motion.div aria-hidden style={{ y: liquidY }} className="rv-liquid">
          <span className="rv-blob" style={{ top: '-24%', left: '27%', width: '45%', height: '85%', background: C.coral, rotate: '22deg' }} />
          <span className="rv-blob" style={{ top: '18%', left: '-14%', width: '70%', height: '54%', background: '#a9fff1', animationDelay: '-5s' }} />
          <span className="rv-blob" style={{ top: '-18%', right: '-8%', width: '54%', height: '55%', background: C.olive, animationDelay: '-8s' }} />
          <span className="rv-blob" style={{ right: '-16%', bottom: '-24%', width: '78%', height: '65%', background: C.lilac, animationDelay: '-11s' }} />
          <span className="rv-blob" style={{ bottom: '-27%', left: '-10%', width: '67%', height: '57%', background: '#f3ffdb', animationDelay: '-3s' }} />
        </motion.div>
        <div aria-hidden className="rv-grain" />

        <header className="relative z-10 flex items-center justify-between px-5 py-6 md:px-[4vw]">
          <a href="#" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
            <WaveLogo />
            HOLOSTAGE
          </a>
          <nav className="hidden gap-7 text-[0.65rem] font-bold uppercase md:flex">
            {[
              ['Live venue', '/concert'],
              ['Holo-pass', '#pass'],
              ['Encore vote', '#vote'],
              ['Shows', '#shows'],
            ].map(([l, h]) => (
              <a key={l} href={h} className="underline-offset-[5px] hover:underline">
                {l}
              </a>
            ))}
          </nav>
          <a href="#shows" className="flex items-center gap-2 rounded-full bg-[#161616] px-4 py-3 text-[0.65rem] font-bold uppercase text-white transition-colors hover:bg-[#2c2a2a]">
            Get tickets <Arrow />
          </a>
        </header>

        <motion.div style={{ y: heroTextY, opacity: heroTextOpacity }} className="relative z-[2] mx-auto mt-[clamp(70px,13vh,160px)] w-[min(1280px,calc(100%-40px))]">
          <motion.p {...rise(0)} className="mb-5 flex items-center gap-3.5 text-[0.65rem] font-bold uppercase tracking-[0.13em]">
            <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-[#161616] text-[0.56rem]">01</span>
            <span className="size-2 animate-pulse rounded-full bg-[#ff3b30] motion-reduce:animate-none" />
            Live now · <span className="tabular-nums">{watching.toLocaleString()}</span> watching
          </motion.p>
          <motion.h1 {...rise(0.06)} className="rv-head max-w-[1040px] origin-left scale-x-[0.96] text-[clamp(4.4rem,12.2vw,11rem)] italic leading-[0.74]">
            Live music
            <span className="rv-outline block">beyond the stage</span>
          </motion.h1>
          <motion.div {...rise(0.14)} className="mt-9 flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <p className="max-w-[380px] text-[0.85rem] leading-relaxed">
              Hologram singers, volumetric stages and light shows you steer. Scan in, join the crowd from your phone, and claim a pass nobody else has.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/concert" className="group flex min-w-[230px] items-center justify-between rounded-full border-[1.5px] border-[#161616] py-1.5 pl-5 pr-1.5 text-[0.7rem] font-bold uppercase transition-colors hover:bg-[#161616] hover:text-white">
                Join the live venue
                <i className="grid size-11 place-items-center rounded-full bg-[#161616] text-white transition-colors group-hover:bg-[#d7ff54] group-hover:text-[#161616]">
                  <Arrow className="w-5" />
                </i>
              </a>
              <a href="#pass" className="flex items-center rounded-full bg-[#d7ff54] px-5 text-[0.7rem] font-bold uppercase ring-[1.5px] ring-[#161616] transition-transform hover:-translate-y-0.5">
                Claim a holo-pass
              </a>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          aria-hidden
          style={{ y: stampY, rotate: stampRotate }}
          className="absolute bottom-[12%] right-[5%] z-[3] hidden size-[130px] place-content-center rounded-full border-2 border-[#161616] text-center after:absolute after:inset-[7px] after:rounded-full after:border after:border-[#161616] md:grid"
        >
          <span className="text-[0.5rem] font-bold tracking-[0.16em]">LIVE</span>
          <strong className="font-cond text-[3.4rem] font-black leading-[0.9]">4.9★</strong>
          <small className="text-[0.5rem] font-bold tracking-[0.16em]">FAN RATING</small>
        </motion.div>

        <a href="#live" className="absolute bottom-6 left-5 z-[4] flex items-center gap-2.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] md:left-[4vw]">
          Scroll to tune in <span className="text-base">↓</span>
        </a>
      </section>

      {/* ── 02 Now transmitting: hologram stage ── */}
      <section id="live" className="relative grid min-h-svh items-center gap-14 bg-[#161616] px-5 pb-24 pt-24 text-[#f6f4ec] md:grid-cols-[0.9fr_1.1fr] md:gap-[6vw] md:px-[clamp(40px,7vw,110px)]">
        <div className="absolute inset-x-5 top-7 md:inset-x-[clamp(40px,7vw,110px)]">
          <SectionIndex n="02" label="Now transmitting" dark />
        </div>
        <div>
          <p className="mb-5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#ff7168]">Not a stream</p>
          <h2 className="rv-head text-[clamp(3.6rem,8vw,8rem)] leading-[0.82]">
            Holograms
            <br />
            that <em className="text-[#ff7168]">move</em>
            <br />
            with you.
          </h2>
          <ul className="mt-10 grid gap-3">
            {features.map((f, i) => (
              <Parallax key={f.title} speed={0.3 + i * 0.3}>
                <li className="flex gap-4 border-t border-white/15 pt-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d7ff54] text-[#161616]">
                    <FeatureIcon name={f.icon} />
                  </span>
                  <div>
                    <h3 className="font-cond text-xl font-extrabold uppercase italic tracking-tight">{f.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/55">{f.body}</p>
                  </div>
                </li>
              </Parallax>
            ))}
          </ul>
        </div>
        <Parallax speed={1} className="relative">
          {/* Liquid orb behind the stage */}
          <div aria-hidden className="absolute left-1/2 top-1/2 aspect-square w-[min(90vw,540px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-[#c6adff]">
            <div className="absolute -inset-[15%] bg-[#a8f2e8] blur-[38px] saturate-[1.2]">
              <span className="absolute -right-[5%] -top-[10%] h-[65%] w-[70%] rounded-full bg-[#ff7168]" />
              <span className="absolute -bottom-[10%] -left-[6%] h-[65%] w-[72%] rounded-full bg-[#53663c]" />
              <span className="absolute -bottom-[10%] -right-[15%] h-[65%] w-[70%] rounded-full bg-[#c6adff]" />
            </div>
            <div className="absolute inset-[14%] rounded-full bg-[#05030f]/85 blur-xl" />
          </div>
          <div className="relative">
            <HologramStage />
          </div>
        </Parallax>
      </section>

      {/* ── 03 Signals + encore vote ── */}
      <section id="vote" className="bg-[#e8f2eb] px-5 py-24 md:px-[clamp(40px,5vw,80px)]">
        <SectionIndex n="03" label="The crowd decides" />
        <div className="mt-12 grid items-end gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="mb-5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#bc3f3a]">Your night in motion</p>
            <h2 className="rv-head max-w-[900px] text-[clamp(3.8rem,10vw,9.5rem)] italic leading-[0.78]">
              The crowd <span className="rv-outline">picks</span> the encore.
            </h2>
            <p className="mt-7 max-w-[380px] text-[0.8rem] leading-relaxed">
              Every vote, every reaction, every scan changes the show. Pick the last song before the lights go out.
            </p>
          </div>
          <Parallax speed={0.8} rotate={1.5} className="w-full text-white lg:w-[420px]">
            <div className="rounded-[28px] bg-[#161616] shadow-[10px_10px_0_#ff7168]">
              <EncoreVote />
            </div>
          </Parallax>
        </div>

        <div className="mt-14 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Parallax key={s.l} speed={[0.3, 1.3, 0.6, 1.6][i]}>
              <article
                className="group relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[2px] p-6 transition-transform duration-200 hover:-translate-y-1.5"
                style={{ background: s.bg, color: s.fg }}
              >
                <span className="text-[0.6rem] font-bold">0{i + 1}</span>
                <strong className="font-cond text-[clamp(4.6rem,11vw,7.5rem)] font-black italic leading-[0.7] tracking-[-0.06em] tabular-nums">{s.n}</strong>
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em]">{s.l}</p>
                <i aria-hidden className="absolute bottom-4 right-5 text-xl transition-transform group-hover:-translate-y-1 group-hover:translate-x-1">
                  ↗
                </i>
              </article>
            </Parallax>
          ))}
        </div>
      </section>

      {/* ── 04 Holo-pass (QR → Supabase) ── */}
      <section className="relative overflow-hidden bg-[#161616] px-0 pb-10 pt-20 text-white">
        <div className="px-5 md:px-[clamp(40px,7vw,110px)]">
          <SectionIndex n="04" label="Scan in" dark />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-40 top-20 size-[34rem] rounded-full bg-[#ff7168]/25 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute -left-40 bottom-0 size-[30rem] rounded-full bg-[#9aece6]/20 blur-[110px]" />
        <HoloPass />
      </section>

      {/* ── 05 Shows ── */}
      <section id="shows" className="grid bg-[#c6adff] md:grid-cols-[0.8fr_1.2fr]">
        <div className="relative grid min-h-[460px] place-items-center overflow-hidden bg-[#ff7168]">
          <div style={{ background: 'repeating-radial-gradient(circle, transparent 0 10px, rgba(255,255,255,.09) 11px 12px), #161616' }}
            className="rv-record grid aspect-square w-[min(70vw,380px)] place-items-center rounded-full shadow-[25px_30px_0_rgba(117,46,44,0.26)] [animation:rv-spin_16s_linear_infinite]">
            <span className="grid size-[29%] place-items-center rounded-full bg-[#d7ff54] font-blk text-lg">H</span>
          </div>
          <p className="absolute -right-16 bottom-11 w-[120%] -rotate-[8deg] bg-[#efffdc] p-2.5 text-center font-cond text-lg font-black italic tracking-[0.1em]">
            SCAN IT / SING IT / VOTE IT / REPEAT IT /
          </p>
        </div>
        <div className="px-5 py-20 md:px-[5vw]">
          <p className="mb-5 text-[0.65rem] font-bold uppercase tracking-[0.16em]">05 / Upcoming in light</p>
          <h2 className="rv-head text-[clamp(3.6rem,7vw,6.5rem)] leading-[0.82]">
            Your seat
            <br />
            is the <em className="rv-outline">headliner.</em>
          </h2>
          <div className="mt-10 text-white">
            <ShowTickets onReserve={(artist) => setToast(`Seat reserved for ${artist}`)} />
          </div>
        </div>
      </section>

      {/* ── Join / footer ── */}
      <footer
        id="holo-merch"
        className="relative min-h-svh overflow-hidden px-5 pb-8 pt-24 text-center md:px-[4vw]"
        style={{
          background: `radial-gradient(ellipse at 5% 10%, ${C.coral}, transparent 46%), radial-gradient(ellipse at 94% 10%, ${C.olive}, transparent 45%), radial-gradient(ellipse at 75% 90%, ${C.lilac}, transparent 52%), radial-gradient(ellipse at 15% 88%, ${C.cream}, transparent 48%), ${C.aqua}`,
        }}
      >
        <div aria-hidden className="rv-grain" />
        <p className="relative z-10 text-[0.65rem] font-bold uppercase tracking-[0.16em]">Ready when you are</p>
        <h2 className="rv-head relative z-10 mt-[10vh] text-[clamp(4.2rem,12vw,11rem)] italic leading-[0.76]">
          Turn it up.
          <br />
          <span className="rv-outline">See the show.</span>
        </h2>
        <button
          type="button"
          onClick={() => setToast('You’re on the list ✨')}
          className="relative z-10 mx-auto mt-12 flex w-[min(280px,85vw)] cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.72rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[8px_8px_0_#161616]"
        >
          Notify me at the drop
          <i className="grid size-11 place-items-center rounded-full bg-[#161616] text-white">
            <Arrow className="w-5" />
          </i>
        </button>
        <div className="absolute inset-x-5 bottom-6 z-10 flex items-end justify-between border-t-[1.5px] border-[#161616] pt-4 md:inset-x-[4vw]">
          <a href="#" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
            <WaveLogo />
            HOLOSTAGE
          </a>
          <p className="hidden text-[0.65rem] md:block">All performers are holograms. The goosebumps are real.</p>
          <span className="text-[0.55rem] font-bold">© 2026 HOLOSTAGE</span>
        </div>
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
              className="rounded-full border-2 border-[#161616] bg-[#d7ff54] px-5 py-3 text-sm font-bold text-[#161616] shadow-[5px_5px_0_#161616]"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
