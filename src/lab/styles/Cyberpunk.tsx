import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, easeOut, useLoginForm } from './shared'

/** 14 Cyberpunk: dark surfaces, restrained neon cyan/pink, clipped corners, HUD layering, glitch only as decoration. */
const clip = '[clip-path:polygon(0_0,calc(100%-16px)_0,100%_16px,100%_100%,16px_100%,0_calc(100%-16px))]'

export default function CyberpunkStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false
  const field =
    'h-12 w-full border border-[#00f0ff]/30 bg-[#00f0ff]/5 px-3 font-mono-dev text-sm text-[#e6faff] outline-none transition-[border-color,box-shadow] placeholder:text-[#00f0ff]/30 focus:border-[#00f0ff] focus:shadow-[0_0_0_1px_#00f0ff,0_0_18px_#00f0ff55]'

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#05060a] bg-[linear-gradient(#00f0ff0d_1px,transparent_1px),linear-gradient(90deg,#00f0ff0d_1px,transparent_1px)] bg-[size:40px_40px] px-5 py-16 font-orbitron text-[#e6faff]">
      <div aria-hidden className="absolute -right-40 top-0 size-[30rem] rounded-full bg-[#ff2bd6]/15 blur-[120px]" />
      <div aria-hidden className="absolute -left-40 bottom-0 size-[30rem] rounded-full bg-[#00f0ff]/10 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, x: still ? 0 : -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, ease: easeOut }}
        className={`relative w-full max-w-md bg-gradient-to-br from-[#00f0ff] via-[#00f0ff]/40 to-[#ff2bd6] p-px ${clip}`}
      >
        <div className={`bg-[#0a0c14]/95 p-8 ${clip}`}>
          <div className="flex items-center justify-between font-mono-dev text-[10px] uppercase tracking-[0.2em] text-[#00f0ff]/70">
            <span>// node: mello.auth</span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 animate-pulse rounded-full bg-[#ff2bd6] motion-reduce:animate-none" /> secure
            </span>
          </div>

          <h1 className="relative mt-6 text-3xl font-black uppercase tracking-wider">
            <span aria-hidden className="absolute inset-0 translate-x-[2px] text-[#ff2bd6] opacity-70">Jack in</span>
            <span aria-hidden className="absolute inset-0 -translate-x-[2px] text-[#00f0ff] opacity-70">Jack in</span>
            <span className="relative">Jack in</span>
          </h1>
          <p className="mt-2 font-mono-dev text-xs text-[#8aa4b8]">Identity verification required.</p>

          <form onSubmit={f.onSubmit} className="mt-8 grid gap-5">
            <label className="grid gap-1.5 text-[10px] uppercase tracking-[0.25em] text-[#00f0ff]">
              ID / Email
              <input type="email" required autoComplete="email" placeholder="netrunner@mello.io" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
            </label>
            <label className="grid gap-1.5 text-[10px] uppercase tracking-[0.25em] text-[#00f0ff]">
              <span className="flex justify-between">Access key <a href="#" className="text-[#ff2bd6] hover:underline">recover</a></span>
              <div className="relative">
                <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="••••••••" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-11`} />
                <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-1 grid w-9 cursor-pointer place-items-center text-[#00f0ff]/60 hover:text-[#00f0ff] [&_svg]:w-[18px]">
                  <EyeIcon open={f.showPassword} />
                </button>
              </div>
            </label>
            <motion.button
              type="submit"
              disabled={!f.isReady}
              whileHover={f.isReady && !still ? { x: 2 } : undefined}
              className={`mt-2 h-12 cursor-pointer bg-[#00f0ff] text-sm font-bold uppercase tracking-[0.3em] text-[#05060a] shadow-[0_0_24px_#00f0ff66] transition-colors hover:bg-[#ff2bd6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff2bd6] disabled:cursor-not-allowed disabled:bg-[#1a2030] disabled:text-[#4a5568] disabled:shadow-none ${clip}`}
            >
              Connect
            </motion.button>
          </form>
        </div>
      </motion.div>

      <Toast show={f.submitted} onClose={f.dismiss} className="border border-[#00f0ff] bg-[#0a0c14] px-4 py-3 font-mono-dev text-xs uppercase tracking-widest text-[#00f0ff] shadow-[0_0_20px_#00f0ff44]" closeClassName="text-[#ff2bd6] hover:text-white" closeLabel="[x]">
        Link established
      </Toast>
    </main>
  )
}
