import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowIcon, EyeIcon, LockIcon, MailIcon, easeOut, useLoginForm } from './shared'

/** Frosted glass: dark aurora gradient, drifting color blobs, translucent card. */
export default function GlassStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false

  const blob = (x: number[], y: number[], duration: number) =>
    still ? {} : { animate: { x, y }, transition: { duration, ease: 'easeInOut' as const, repeat: Infinity, repeatType: 'mirror' as const } }

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#0b0b1a] px-5 py-16 font-inter text-white">
      {/* Aurora blobs */}
      <motion.div aria-hidden className="absolute -left-24 -top-24 size-96 rounded-full bg-fuchsia-500/50 blur-3xl" {...blob([0, 80], [0, 60], 14)} />
      <motion.div aria-hidden className="absolute -bottom-32 -right-16 size-[28rem] rounded-full bg-cyan-400/40 blur-3xl" {...blob([0, -90], [0, -50], 17)} />
      <motion.div aria-hidden className="absolute left-[calc(50%-9rem)] top-[calc(50%-9rem)] size-72 rounded-full bg-indigo-500/40 blur-3xl" {...blob([-40, 40], [30, -30], 11)} />

      <motion.div
        className="relative w-full max-w-md rounded-3xl border border-white/20 bg-white/10 p-8 shadow-[0_8px_40px_rgba(0,0,0,0.35)] backdrop-blur-2xl sm:p-10"
        initial={{ opacity: 0, y: still ? 0 : 20, scale: still ? 1 : 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: easeOut }}
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-400 to-cyan-300 text-lg font-bold text-[#0b0b1a]">
            m
          </div>
          <span className="text-sm font-medium text-white/70">mello</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm text-white/60">Sign in to pick up where you left off.</p>

        <form onSubmit={f.onSubmit} className="mt-8 grid gap-5">
          <label className="grid gap-2 text-xs font-medium text-white/70">
            Email
            <div className="flex h-12 items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 transition-colors focus-within:border-white/50 focus-within:bg-white/10">
              <span className="w-5 text-white/50"><MailIcon /></span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={f.email}
                onChange={(e) => f.setEmail(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />
            </div>
          </label>

          <label className="grid gap-2 text-xs font-medium text-white/70">
            <span className="flex justify-between">
              Password
              <a href="#" className="text-cyan-300 hover:text-cyan-200">Forgot?</a>
            </span>
            <div className="flex h-12 items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 transition-colors focus-within:border-white/50 focus-within:bg-white/10">
              <span className="w-5 text-white/50"><LockIcon /></span>
              <input
                type={f.showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={f.password}
                onChange={(e) => f.setPassword(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />
              <motion.button
                type="button"
                onClick={f.togglePassword}
                aria-label={f.showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={f.showPassword}
                whileTap={{ scale: 0.9 }}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white [&_svg]:w-[18px]"
              >
                <EyeIcon open={f.showPassword} />
              </motion.button>
            </div>
          </label>

          <motion.button
            type="submit"
            disabled={!f.isReady}
            whileHover={f.isReady && !still ? { scale: 1.02 } : undefined}
            whileTap={f.isReady && !still ? { scale: 0.98 } : undefined}
            transition={{ duration: 0.15 }}
            className="mt-2 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-[#0b0b1a] shadow-[0_0_30px_rgba(255,255,255,0.25)] transition-opacity disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none [&_svg]:w-[18px]"
          >
            Sign in <ArrowIcon />
          </motion.button>
        </form>

        <p className="mt-8 text-center text-xs text-white/50">
          New here? <a href="#" className="font-medium text-white hover:underline">Create an account</a>
        </p>
      </motion.div>

      <div aria-live="polite" role="status">
        <AnimatePresence>
          {f.submitted && (
            <motion.div
              initial={{ opacity: 0, y: still ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: still ? 0 : 16 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.2 }}
              className="fixed bottom-24 right-5 z-20 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur-xl"
            >
              <span className="grid size-6 place-items-center rounded-full bg-emerald-400 text-xs text-[#0b0b1a]">✓</span>
              You’re signed in
              <button type="button" onClick={f.dismiss} className="cursor-pointer rounded-lg px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white">
                Close
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
