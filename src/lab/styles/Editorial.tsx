import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EyeIcon, easeOut, useLoginForm } from './shared'

/** Editorial minimal: warm paper, big serif headline, hairline inputs, lots of whitespace. */
export default function EditorialStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: still ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: easeOut, delay },
  })
  const field =
    'h-11 w-full border-0 border-b border-stone-300 bg-transparent text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-900'

  return (
    <main className="grid min-h-dvh bg-[#faf7f2] font-inter text-stone-900 md:grid-cols-2">
      <section className="flex flex-col justify-between border-stone-200 px-6 pb-6 pt-8 md:border-r md:px-12 md:py-12">
        <span className="text-sm font-semibold tracking-tight">mello.</span>
        <motion.h1
          {...rise(0)}
          className="my-12 font-serif-display text-6xl leading-[0.95] tracking-tight md:text-8xl"
        >
          Good to have
          <br />
          you <em className="text-[#c2410c]">back.</em>
        </motion.h1>
        <p className="hidden max-w-xs text-sm leading-relaxed text-stone-500 md:block">
          Vol. 04 — All your ideas, people, and projects, exactly where you left them.
        </p>
      </section>

      <section className="flex items-center px-6 pb-16 md:px-12">
        <motion.form {...rise(0.1)} onSubmit={f.onSubmit} className="grid w-full max-w-sm gap-8">
          <div>
            <h2 className="text-lg font-semibold">Sign in</h2>
            <p className="mt-1 text-sm text-stone-500">Use your email and password.</p>
          </div>

          <label className="grid gap-1 text-xs uppercase tracking-[0.15em] text-stone-500">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={f.email}
              onChange={(e) => f.setEmail(e.target.value)}
              className={field}
            />
          </label>

          <label className="grid gap-1 text-xs uppercase tracking-[0.15em] text-stone-500">
            <span className="flex justify-between">
              Password
              <a href="#" className="normal-case tracking-normal text-stone-900 underline-offset-4 hover:underline">Forgot?</a>
            </span>
            <div className="relative">
              <input
                type={f.showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={f.password}
                onChange={(e) => f.setPassword(e.target.value)}
                className={`${field} pr-10`}
              />
              <button
                type="button"
                onClick={f.togglePassword}
                aria-label={f.showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={f.showPassword}
                className="absolute bottom-2 right-0 grid size-8 cursor-pointer place-items-center text-stone-400 transition-colors hover:text-stone-900 [&_svg]:w-[18px]"
              >
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={!f.isReady}
            className="group flex h-12 cursor-pointer items-center justify-between rounded-full bg-stone-900 px-6 text-sm font-medium text-[#faf7f2] transition-colors hover:bg-[#c2410c] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            Continue
            <span className="transition-transform duration-200 ease-out group-hover:translate-x-1 group-disabled:translate-x-0">→</span>
          </button>

          <p className="text-sm text-stone-500">
            New reader? <a href="#" className="text-stone-900 underline underline-offset-4">Subscribe</a>
          </p>
        </motion.form>
      </section>

      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center">
        <AnimatePresence>
          {f.submitted && (
            <motion.div
              initial={{ opacity: 0, y: still ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: easeOut }}
              className="pointer-events-auto flex items-center gap-4 rounded-full bg-stone-900 px-5 py-2.5 text-sm text-[#faf7f2]"
            >
              <span className="font-serif-display text-base italic">Welcome back.</span>
              <button type="button" onClick={f.dismiss} className="cursor-pointer text-xs text-stone-400 hover:text-white">
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
