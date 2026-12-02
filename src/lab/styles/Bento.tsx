import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, easeOut, useLoginForm } from './shared'

/** 05 Bento Grid: modular tiles sized by importance, consistent gaps and radii. */
export default function BentoStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false
  const tile = 'rounded-[28px] bg-white p-6'
  const pop = (i: number) => ({
    initial: { opacity: 0, scale: still ? 1 : 0.96 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.35, ease: easeOut, delay: i * 0.05 },
  })
  const field =
    'h-12 w-full rounded-2xl bg-[#f5f5f7] px-4 text-[15px] outline-none ring-[#0071e3] transition-shadow placeholder:text-neutral-400 focus:ring-2'

  return (
    <main className="min-h-dvh bg-[#f5f5f7] px-4 pb-28 pt-10 font-inter text-[#1d1d1f] md:px-8">
      <div className="mx-auto grid max-w-5xl auto-rows-[minmax(140px,auto)] gap-4 md:grid-cols-4">
        {/* Hero tile */}
        <motion.section {...pop(0)} className={`${tile} flex flex-col justify-between md:col-span-2 md:row-span-2`}>
          <span className="text-sm font-semibold">mello</span>
          <h1 className="mt-10 text-5xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-6xl">
            Your work.
            <br />
            <span className="bg-gradient-to-r from-[#0071e3] to-[#a855f7] bg-clip-text text-transparent">All in one place.</span>
          </h1>
        </motion.section>

        {/* Login tile (primary action, biggest) */}
        <motion.section {...pop(1)} className={`${tile} md:col-span-2 md:row-span-3`}>
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <form onSubmit={f.onSubmit} className="mt-6 grid gap-4">
            <input aria-label="Email" type="email" required autoComplete="email" placeholder="Email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
            <div className="relative">
              <input aria-label="Password" type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-12`} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-2 grid w-9 cursor-pointer place-items-center text-neutral-400 hover:text-neutral-800 [&_svg]:w-[18px]">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
            <motion.button whileTap={f.isReady && !still ? { scale: 0.98 } : undefined} type="submit" disabled={!f.isReady} className="h-12 cursor-pointer rounded-full bg-[#0071e3] text-[15px] font-medium text-white transition-colors hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400">
              Continue
            </motion.button>
            <a href="#" className="text-center text-sm text-[#0071e3] hover:underline">Forgot password?</a>
          </form>
        </motion.section>

        <motion.section {...pop(2)} className={`${tile} bg-[#1d1d1f] text-white`}>
          <p className="text-sm text-white/60">Waiting for you</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight">3</p>
          <p className="text-sm text-white/60">projects updated</p>
        </motion.section>

        <motion.section {...pop(3)} className={`${tile} flex flex-col justify-between`}>
          <p className="text-sm text-neutral-500">Team online</p>
          <div className="flex -space-x-2">
            {['#f97316', '#22c55e', '#3b82f6', '#a855f7'].map((c) => (
              <span key={c} className="size-9 rounded-full border-2 border-white" style={{ background: c }} />
            ))}
          </div>
        </motion.section>

        <motion.section {...pop(4)} className={`${tile} md:col-span-2 bg-gradient-to-br from-[#e0f2fe] to-[#ede9fe]`}>
          <p className="text-sm font-medium text-neutral-500">New here?</p>
          <a href="#" className="mt-2 inline-block text-xl font-semibold text-[#0071e3] hover:underline">Create your account →</a>
        </motion.section>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-full bg-[#1d1d1f] px-5 py-3 text-sm text-white" closeClassName="text-white/60 hover:text-white">
        ✓ Signed in
      </Toast>
    </main>
  )
}
