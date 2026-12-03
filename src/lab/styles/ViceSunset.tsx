import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, easeOut, useLoginForm } from './shared'

/**
 * 16 Neon Sunset: an original style inspired by the GTA VI marketing look (Miami-style neon sunset,
 * heavy condensed poster type, tilted postcard collage, palm silhouettes). All art is drawn in CSS/SVG;
 * no game assets, logos or names are used.
 */

function Palm({ className = '', flip = false, still }: { className?: string; flip?: boolean; still: boolean }) {
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 220 420"
      className={`absolute origin-bottom ${className}`}
      style={{ scaleX: flip ? -1 : 1 }}
      animate={still ? undefined : { rotate: [-1.5, 1.5, -1.5] }}
      transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
    >
      <g fill="none" stroke="#1b0b2b" strokeLinecap="round">
        <path d="M100 420 C 92 330, 104 230, 130 130" strokeWidth="13" />
        <path d="M130 130 C 95 95, 55 100, 15 150" strokeWidth="11" />
        <path d="M130 130 C 100 70, 60 50, 20 60" strokeWidth="11" />
        <path d="M130 130 C 140 70, 170 40, 205 45" strokeWidth="11" />
        <path d="M130 130 C 175 105, 200 125, 215 170" strokeWidth="11" />
        <path d="M130 130 C 125 90, 120 50, 95 15" strokeWidth="10" />
      </g>
    </motion.svg>
  )
}

const postcards = [
  {
    label: 'Ocean Dr.',
    rotate: -8,
    scene: 'bg-[linear-gradient(#36d1dc_0%,#ff9a9e_55%,#f6d365_56%,#f6d365_100%)]',
    extra: <span className="absolute left-1/2 top-[38%] size-10 -translate-x-1/2 rounded-full bg-[#fff3b0]" />,
  },
  {
    label: 'Night Shift',
    rotate: 5,
    scene: 'bg-[linear-gradient(#120024_0%,#3a0b5c_60%,#ff2e88_100%)]',
    extra: (
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0b0016] [clip-path:polygon(0_100%,0_40%,12%_40%,12%_15%,22%_15%,22%_55%,34%_55%,34%_0,44%_0,44%_45%,58%_45%,58%_25%,70%_25%,70%_60%,82%_60%,82%_30%,92%_30%,92%_70%,100%_70%,100%_100%)]" />
    ),
  },
  {
    label: 'Downtown',
    rotate: -3,
    scene: 'bg-[linear-gradient(#ff6a88_0%,#ff9a44_50%,#fcd34d_100%)]',
    extra: (
      <span className="absolute inset-x-0 bottom-0 h-3/5 bg-[#2a0d3a] [clip-path:polygon(0_100%,0_55%,10%_55%,10%_30%,18%_30%,18%_50%,30%_50%,30%_10%,38%_10%,38%_45%,50%_45%,50%_20%,62%_20%,62%_55%,74%_55%,74%_35%,86%_35%,86%_60%,100%_60%,100%_100%)]" />
    ),
  },
]

export default function ViceSunsetStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false
  const field =
    'h-12 w-full rounded-lg border border-white/15 bg-black/40 px-4 text-[15px] font-medium text-white outline-none transition-[border-color,box-shadow] placeholder:text-white/35 focus:border-[#ff4fa3] focus:shadow-[0_0_0_3px_rgba(255,79,163,0.3)]'

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[linear-gradient(180deg,#2b0a4a_0%,#8a1e7a_32%,#ff4f7b_58%,#ff9a3c_74%,#ffd36b_86%)] font-inter text-white">
      {/* Sun + ocean */}
      <div aria-hidden className="absolute left-1/2 top-[52%] size-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#fff6c2_0%,#ffd36b_45%,#ff8a3d_70%,transparent_72%)] opacity-90" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[24%] bg-[linear-gradient(#ff7b54,#5b1a6e_70%,#2b0a4a)]">
        <div className="h-full bg-[repeating-linear-gradient(180deg,transparent_0_10px,rgba(255,214,140,0.35)_10px_12px)]" />
      </div>
      <Palm still={still} className="-left-10 bottom-0 h-[70vh] max-h-[640px]" />
      <Palm still={still} flip className="-right-12 bottom-0 h-[58vh] max-h-[520px]" />

      <div className="relative mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-5 pb-28 pt-12 md:grid-cols-[1.15fr_1fr] md:px-10">
        {/* Poster side */}
        <section>
          <motion.p
            initial={{ opacity: 0, x: still ? 0 : -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: easeOut }}
            className="font-script text-2xl text-[#fff3b0] [text-shadow:0_2px_0_#b0185e] md:text-3xl"
          >
            Sunshine state of mind
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: still ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: easeOut, delay: 0.05 }}
            className="mt-1 font-anton text-[clamp(4rem,11vw,8.5rem)] uppercase leading-[0.85] tracking-tight"
          >
            <span className="bg-[linear-gradient(180deg,#ffe36e_0%,#ff8a3d_45%,#ff2e88_100%)] bg-clip-text text-transparent [filter:drop-shadow(4px_4px_0_#2b0a4a)]">
              Welcome
              <br />
              back
            </span>
          </motion.h1>

          {/* Postcard collage */}
          <div className="mt-8 hidden h-44 md:flex" aria-hidden>
            {postcards.map((p, i) => (
              <motion.div
                key={p.label}
                initial={{ opacity: 0, y: still ? 0 : 40, rotate: still ? p.rotate : 0 }}
                animate={{ opacity: 1, y: 0, rotate: p.rotate }}
                transition={{ type: 'spring', duration: 0.45, bounce: 0.3, delay: 0.15 + i * 0.08 }}
                whileHover={still ? undefined : { y: -8, rotate: 0, zIndex: 10 }}
                className="-mr-6 w-44 shrink-0 bg-white p-2 pb-7 shadow-[0_12px_30px_rgba(43,10,74,0.45)]"
              >
                <div className={`relative h-28 overflow-hidden ${p.scene}`}>{p.extra}</div>
                <p className="mt-1.5 text-center font-script text-sm text-[#8a1e7a]">{p.label}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Login panel */}
        <motion.section
          initial={{ opacity: 0, x: still ? 0 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: easeOut, delay: 0.1 }}
          className="w-full max-w-md justify-self-center rounded-2xl border border-[#ff4fa3]/40 bg-[#1b0b2b]/80 p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_20px_60px_rgba(27,11,43,0.6),0_0_40px_rgba(255,79,163,0.25)] backdrop-blur-md sm:p-8 md:justify-self-end"
        >
          <div className="flex items-center justify-between">
            <span className="font-anton text-2xl uppercase tracking-wide">
              mello<span className="text-[#ff4fa3]">.</span>
            </span>
            <span className="rounded bg-[#ff4fa3] px-2 py-0.5 font-anton text-xs uppercase tracking-widest text-[#1b0b2b]">Online</span>
          </div>

          <form onSubmit={f.onSubmit} className="mt-7 grid gap-5">
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#ffb3d1]">
              Email
              <input type="email" required autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
            </label>
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#ffb3d1]">
              <span className="flex justify-between">
                Password
                <a href="#" className="tracking-normal normal-case text-[#ffd36b] hover:underline">Forgot?</a>
              </span>
              <div className="relative">
                <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="••••••••" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-12`} />
                <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-1.5 grid w-9 cursor-pointer place-items-center rounded-md text-white/50 hover:text-[#ff4fa3] [&_svg]:w-5">
                  <EyeIcon open={f.showPassword} />
                </button>
              </div>
            </label>

            <motion.button
              type="submit"
              disabled={!f.isReady}
              whileHover={f.isReady && !still ? { scale: 1.02 } : undefined}
              whileTap={f.isReady && !still ? { scale: 0.97 } : undefined}
              transition={{ duration: 0.15 }}
              className="mt-2 h-14 cursor-pointer rounded-lg bg-[linear-gradient(90deg,#ff2e88,#ff8a3d,#ffd36b)] font-anton text-xl uppercase tracking-wider text-[#1b0b2b] shadow-[0_8px_24px_rgba(255,46,136,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffd36b] disabled:cursor-not-allowed disabled:bg-none disabled:bg-white/10 disabled:text-white/35 disabled:shadow-none"
            >
              Let’s ride
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-white/60">
            New in town? <a href="#" className="font-semibold text-[#ffd36b] hover:underline">Create an account</a>
          </p>
        </motion.section>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-lg border border-[#ff4fa3]/50 bg-[#1b0b2b] px-4 py-3 font-anton text-lg uppercase tracking-wide text-[#ffd36b] shadow-[0_0_30px_rgba(255,79,163,0.4)]" closeClassName="font-inter text-xs normal-case text-white/60 hover:text-white">
        Mission passed
      </Toast>
    </main>
  )
}
