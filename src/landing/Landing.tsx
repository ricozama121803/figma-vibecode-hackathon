import { useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import HologramStage from './HologramStage'
import Parallax from './Parallax'
import LiveConcerts, { useLobby } from './LiveConcerts'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import { features, platformFeatures } from '../data/concert'
import {
  DJ_JOURNEY_STEPS,
  FAN_JOURNEY_STEPS,
  loadCompletedJourneySteps,
  loadJourneyRole,
  saveJourneyRole,
  type JourneyRole,
} from '../lib/holoState'

// Liquid palette (from the Figma Make "Reverb" design).
const C = { ink: '#161616', aqua: '#9aece6', coral: '#ff7168', lilac: '#c6adff', olive: '#53663c', cream: '#efffdc', acid: '#d7ff54' }

function FeatureIcon({ name }: { name: (typeof features)[number]['icon'] }) {
  const paths = {
    stage: 'M12 3v4m-6 2 2 2m10-2-2 2M5 21h14M8 21l1.5-8h5L16 21M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    vote: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    merch: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Zm13-3a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14',
  }
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}

function SectionIndex({ n, total = '04', label, dark = false }: { n: string; total?: string; label: string; dark?: boolean }) {
  return (
    <div className={`flex justify-between border-t pt-3 text-[0.6rem] font-semibold uppercase tracking-[0.1em] ${dark ? 'border-white/20 text-white/50' : 'border-black/25 text-black/55'}`}>
      <span>{n} / {total}</span>
      <span>{label}</span>
    </div>
  )
}

const steps = [
  { n: '01', t: 'Design with AI Studio', b: 'Build your 3D stage, holographic performer, and custom avatar in seconds.', bg: C.coral, fg: C.ink, href: '/studio' },
  { n: '02', t: 'Mint Holo-Tickets', b: 'Grab animated QR passes, trade collectibles, or equip gear from the market.', bg: C.aqua, fg: C.ink, href: '/tickets' },
  { n: '03', t: 'DJ & Go Live', b: 'Load YouTube, Spotify or SoundCloud tracks, launch polls, and push promos.', bg: C.lilac, fg: C.ink, href: '/dj' },
  { n: '04', t: 'Dance, Chat & Light Up', b: 'Sync dance squads, talk in proximity voice, and control stage lasers live.', bg: C.olive, fg: '#fff', href: '/concert' },
]

/** Landing page for HOLOSTAGE: live holographic concert rooms, 3D stage/avatar/AI studio, ticketing, and marketplace. */
export default function Landing() {
  const still = useReducedMotion() ?? false
  const { scrollY } = useScroll()
  const heroTextY = useTransform(scrollY, [0, 700], still ? [0, 0] : [0, -140])
  const heroTextOpacity = useTransform(scrollY, [0, 600], still ? [1, 1] : [1, 0.15])
  const liquidY = useTransform(scrollY, [0, 900], still ? [0, 0] : [0, 260])
  const { rooms, online } = useLobby()
  const liveCount = rooms?.length ?? 0
  const [role, setRole] = useState<JourneyRole>(() => loadJourneyRole())
  const [completed] = useState(() => loadCompletedJourneySteps())
  const pathSteps = role === 'dj' ? DJ_JOURNEY_STEPS : FAN_JOURNEY_STEPS
  const nextStep = pathSteps.find((s) => !completed.includes(s.id)) ?? pathSteps[0]

  function chooseRole(r: JourneyRole) {
    setRole(r)
    saveJourneyRole(r)
  }

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: still ? 0 : 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const, delay },
  })

  return (
    <div className="overflow-x-hidden bg-[#161616] font-dm text-[#161616] antialiased">
      {/* ── 01 Hero ── */}
      <section className="relative isolate min-h-svh overflow-hidden pb-24">
        <motion.div aria-hidden style={{ y: liquidY }} className="absolute inset-0 -z-10">
          <LiquidField />
        </motion.div>
        <div aria-hidden className="rv-grain" />

        <header className="relative z-10 flex items-center justify-between gap-3 px-5 py-6 md:px-[4vw]">
          <a href="/" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
            <WaveLogo />
            HOLOSTAGE
          </a>
          <nav className="hidden gap-6 text-[0.65rem] font-bold uppercase lg:flex">
            {[
              ['Live now', '#live-now'],
              ['AI Studio', '/studio'],
              ['Tickets', '/tickets'],
              ['Marketplace', '/marketplace'],
              ['Join with code', '/concert'],
            ].map(([l, h]) => (
              <a key={l} href={h} className="underline-offset-[5px] hover:underline">
                {l}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href="/studio" className="rounded-full border-[1.5px] border-[#161616] bg-white/60 px-3.5 py-2.5 text-[0.62rem] font-bold uppercase backdrop-blur hover:bg-white lg:hidden">
              Studio
            </a>
            <a href="/dj" className="flex items-center gap-2 rounded-full bg-[#161616] px-4 py-3 text-[0.65rem] font-bold uppercase text-white transition-colors hover:bg-[#2c2a2a]">
              Host a concert <Arrow />
            </a>
          </div>
        </header>

        <div className="relative z-[2] mx-auto mt-[clamp(36px,7vh,96px)] grid w-[min(1280px,calc(100%-40px))] items-center gap-12 lg:grid-cols-[1fr_420px]">
          <motion.div style={{ y: heroTextY, opacity: heroTextOpacity }}>
            <motion.p {...rise(0)} className="mb-5 flex items-center gap-3.5 text-[0.65rem] font-bold uppercase tracking-[0.13em]">
              <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-[#161616] text-[0.56rem]">01</span>
              <span className={`size-2 rounded-full ${liveCount ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-black/30'}`} />
              {liveCount ? `${liveCount} ${liveCount === 1 ? 'concert' : 'concerts'} live now` : 'Holographic concert platform'}
            </motion.p>
            <motion.h1 {...rise(0.06)} className="rv-head max-w-[1040px] origin-left scale-x-[0.96] text-[clamp(4rem,9vw,8.6rem)] italic leading-[0.76]">
              Scan in.
              <span className="rv-outline block">You’re in</span>
              the show.
            </motion.h1>
            <motion.div {...rise(0.14)} className="mt-8 flex flex-col items-start gap-5">
              <p className="max-w-[460px] text-[0.85rem] leading-relaxed">
                Follow the guided 4-step flow: craft your 3D stage &amp; avatar with AI, mint a holographic QR ticket, and step into a live crowd.
              </p>

              <div className="w-full max-w-[560px] rounded-[24px] border-2 border-[#161616] bg-[#e8f2eb]/90 p-4 shadow-[6px_6px_0_#161616] backdrop-blur">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Guided Showtime Path</span>
                  <div className="inline-flex rounded-full border-2 border-[#161616] bg-white p-0.5 text-[0.58rem] font-bold uppercase">
                    {(['fan', 'dj'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => chooseRole(r)}
                        className={`cursor-pointer rounded-full px-3 py-1 transition-colors ${role === r ? 'bg-[#161616] text-[#d7ff54]' : 'hover:bg-black/5'}`}
                      >
                        {r === 'fan' ? "I'm a Fan" : "I'm a DJ / Host"}
                      </button>
                    ))}
                  </div>
                </div>

                <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                  {pathSteps.map((s) => {
                    const isDone = completed.includes(s.id)
                    const isNext = nextStep.id === s.id
                    return (
                      <li key={s.id}>
                        <a
                          href={s.href}
                          className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#161616] px-3 py-2.5 transition-transform hover:-translate-y-0.5 ${
                            isNext ? 'bg-[#d7ff54]' : isDone ? 'bg-[#161616] text-white' : 'bg-white/85 hover:bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`text-[0.58rem] font-bold uppercase tracking-wider ${isDone && !isNext ? 'text-[#d7ff54]' : 'opacity-65'}`}>
                              {isDone ? '✓ Done' : isNext ? `Next · Step ${s.num}` : `Step ${s.num}`}
                            </p>
                            <p className="truncate font-cond text-lg font-black uppercase italic leading-none">{s.label}</p>
                          </div>
                          <span className="shrink-0 text-xs font-black">→</span>
                        </a>
                      </li>
                    )
                  })}
                </ol>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a
                    href={nextStep.href}
                    className="group flex flex-1 min-w-[210px] items-center justify-between rounded-full border-2 border-[#161616] bg-[#161616] py-1.5 pl-5 pr-1.5 text-[0.7rem] font-bold uppercase text-white transition-colors hover:bg-[#2c2a2a]"
                  >
                    <span>
                      {completed.length > 0 ? `Continue · Step ${nextStep.num}: ${nextStep.shortLabel}` : `Start Step ${nextStep.num}: ${nextStep.shortLabel}`}
                    </span>
                    <i className="grid size-9 place-items-center rounded-full bg-[#d7ff54] text-[#161616]">
                      <Arrow className="w-4" />
                    </i>
                  </a>
                  <a href="/concert" className="rounded-full border-2 border-[#161616] bg-white px-4 py-2.5 text-[0.68rem] font-bold uppercase hover:bg-[#d7ff54]">
                    Join code
                  </a>
                  <a href="/dj" className="rounded-full border-2 border-[#161616] bg-white px-4 py-2.5 text-[0.68rem] font-bold uppercase hover:bg-[#9aece6]">
                    DJ booth
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>

          <motion.div {...rise(0.2)} id="live-now" className="scroll-mt-8">
            <LiveConcerts rooms={rooms} online={online} />
          </motion.div>
        </div>

        <a href="#stage" className="absolute bottom-6 left-5 z-[4] flex items-center gap-2.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] md:left-[4vw]">
          Scroll to tune in <span className="text-base">↓</span>
        </a>
      </section>

      {/* ── 02 The stage ── */}
      <section id="stage" className="relative grid min-h-svh items-center gap-14 bg-[#161616] px-5 pb-24 pt-24 text-[#f6f4ec] md:grid-cols-[0.9fr_1.1fr] md:gap-[6vw] md:px-[clamp(40px,7vw,110px)]">
        <div className="absolute inset-x-5 top-7 md:inset-x-[clamp(40px,7vw,110px)]">
          <SectionIndex n="02" label="Inside a concert" dark />
        </div>
        <div>
          <p className="mb-5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#ff7168]">Not a stream</p>
          <h2 className="rv-head text-[clamp(3.6rem,8vw,8rem)] leading-[0.82]">
            A room
            <br />
            that <em className="text-[#ff7168]">moves</em>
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

      {/* ── 03 Platform Features (Top 10) ── */}
      <section id="features" className="bg-[#161616] px-5 pb-24 pt-12 text-[#f6f4ec] md:px-[clamp(40px,5vw,80px)]">
        <SectionIndex n="03" label="Platform suite" dark />
        <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="rv-head text-[clamp(3.2rem,8vw,6.8rem)] italic leading-[0.82]">
            Everything <span className="text-[#d7ff54]">live</span> in one stage.
          </h2>
          <a href="/studio" className="rounded-full bg-[#d7ff54] px-5 py-2.5 text-[0.68rem] font-bold uppercase text-[#161616]">
            Open AI &amp; 3D Studio →
          </a>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {platformFeatures.map((pf) => (
            <a
              key={pf.num}
              href={pf.href}
              className="group flex flex-col justify-between rounded-[22px] border border-white/15 bg-white/[0.04] p-4 transition-colors hover:border-[#d7ff54] hover:bg-white/[0.09]"
            >
              <div>
                <div className="flex items-center justify-between text-[0.6rem] font-bold uppercase tracking-widest">
                  <span className="text-[#9aece6]">{pf.num}</span>
                  <span className="rounded-full border border-white/20 px-2 py-0.5 text-white/75 group-hover:border-[#d7ff54] group-hover:text-[#d7ff54]">{pf.tag}</span>
                </div>
                <h3 className="mt-3 font-cond text-xl font-black uppercase italic leading-none group-hover:text-[#d7ff54]">{pf.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-white/60">{pf.body}</p>
              </div>
              <span className="mt-4 text-[0.6rem] font-bold uppercase tracking-wider text-white/50 group-hover:text-white">Launch →</span>
            </a>
          ))}
        </div>
      </section>

      {/* ── 04 How it works ── */}
      <section id="how" className="bg-[#e8f2eb] px-5 py-24 md:px-[clamp(40px,5vw,80px)]">
        <SectionIndex n="04" label="How it works" />
        <div className="mt-12">
          <p className="mb-5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#bc3f3a]">For DJs, artists &amp; fans</p>
          <h2 className="rv-head max-w-[900px] text-[clamp(3.8rem,10vw,9.5rem)] italic leading-[0.78]">
            Your <span className="rv-outline">crowd.</span> Your world.
          </h2>
        </div>
        <div className="mt-14 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Parallax key={s.n} speed={[0.3, 1.3, 0.6, 1.6][i]}>
              <a
                href={s.href}
                className="group flex min-h-[260px] flex-col justify-between rounded-[2px] p-6 transition-transform duration-200 hover:-translate-y-1.5"
                style={{ background: s.bg, color: s.fg }}
              >
                <div className="flex items-start justify-between">
                  <strong className="font-cond text-[clamp(4.6rem,11vw,7rem)] font-black italic leading-[0.7] tracking-[-0.06em]">{s.n}</strong>
                  <span className="rounded-full border border-current px-2.5 py-1 text-[0.58rem] font-bold uppercase opacity-75 group-hover:opacity-100">
                    Open Step →
                  </span>
                </div>
                <div>
                  <p className="font-cond text-2xl font-black uppercase italic leading-none">{s.t}</p>
                  <p className="mt-2 text-sm leading-snug opacity-80">{s.b}</p>
                </div>
              </a>
            </Parallax>
          ))}
        </div>
      </section>

      {/* ── Footer CTA ── */}
      <footer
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
          <span className="rv-outline">Host the show.</span>
        </h2>
        <div className="relative z-10 mx-auto mt-12 flex flex-wrap justify-center gap-3">
          <a
            href="/dj"
            className="flex w-[min(270px,85vw)] items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.72rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[8px_8px_0_#161616]"
          >
            Host a concert
            <i className="grid size-11 place-items-center rounded-full bg-[#161616] text-white">
              <Arrow className="w-5" />
            </i>
          </a>
          <a
            href="/studio"
            className="flex items-center rounded-full border-2 border-[#161616] bg-white/80 px-6 py-3.5 text-[0.72rem] font-bold uppercase backdrop-blur hover:bg-white"
          >
            Customize in AI Studio
          </a>
        </div>
        <div className="absolute inset-x-5 bottom-6 z-10 flex items-end justify-between border-t-[1.5px] border-[#161616] pt-4 md:inset-x-[4vw]">
          <a href="/" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
            <WaveLogo />
            HOLOSTAGE
          </a>
          <p className="hidden text-[0.65rem] md:block">The performer is a hologram. The crowd is real.</p>
          <span className="text-[0.55rem] font-bold">© 2026 HOLOSTAGE</span>
        </div>
      </footer>
    </div>
  )
}
