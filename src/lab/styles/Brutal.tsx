import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowIcon, EyeIcon, useLoginForm } from './shared'

/** Neo-brutalist: thick black borders, hard offset shadows, loud yellow, grotesk type. */
export default function BrutalStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false

  const press = still ? undefined : { x: 4, y: 4, boxShadow: '0px 0px 0 #000' }
  const input =
    'h-12 w-full border-[3px] border-black bg-white px-3 text-base font-medium outline-none transition-shadow placeholder:text-black/40 focus:shadow-[4px_4px_0_#000]'

  return (
    <main className="grid min-h-dvh place-items-center bg-[#f4efe6] bg-[radial-gradient(#00000022_1px,transparent_1px)] [background-size:18px_18px] px-5 py-16 font-grotesk text-black">
      <motion.div
        className="relative w-full max-w-md border-[3px] border-black bg-white p-7 shadow-[10px_10px_0_#000] sm:p-9"
        initial={{ opacity: 0, rotate: still ? 0 : -2, y: still ? 0 : 24 }}
        animate={{ opacity: 1, rotate: 0, y: 0 }}
        transition={{ type: 'spring', duration: 0.4, bounce: 0.35 }}
      >
        <span className="absolute -top-4 left-6 rotate-[-3deg] border-[3px] border-black bg-[#ff6b9d] px-3 py-0.5 text-xs font-bold uppercase tracking-wider">
          mello
        </span>

        <h1 className="text-5xl font-bold uppercase leading-[0.9] tracking-tight">
          Log
          <br />
          <span className="bg-[#ffe14d] px-1">in.</span>
        </h1>
        <p className="mt-4 text-sm font-medium">No fluff. Just your stuff.</p>

        <form onSubmit={f.onSubmit} className="mt-8 grid gap-5">
          <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={f.email}
              onChange={(e) => f.setEmail(e.target.value)}
              className={input}
            />
          </label>

          <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider">
            <span className="flex justify-between">
              Password
              <a href="#" className="underline decoration-2 underline-offset-2 hover:bg-[#ffe14d]">Forgot?</a>
            </span>
            <div className="relative">
              <input
                type={f.showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={f.password}
                onChange={(e) => f.setPassword(e.target.value)}
                className={`${input} pr-14`}
              />
              <button
                type="button"
                onClick={f.togglePassword}
                aria-label={f.showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={f.showPassword}
                className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center border-l-[3px] border-black bg-[#7dd3fc] hover:bg-[#ffe14d] [&_svg]:w-5"
              >
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>

          <motion.button
            type="submit"
            disabled={!f.isReady}
            whileTap={f.isReady ? press : undefined}
            transition={{ duration: 0.08 }}
            className="mt-3 flex h-14 cursor-pointer items-center justify-center gap-2 border-[3px] border-black bg-[#ffe14d] text-lg font-bold uppercase shadow-[5px_5px_0_#000] transition-colors hover:bg-[#ff6b9d] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-black/40 disabled:shadow-none [&_svg]:w-6"
          >
            Sign in <ArrowIcon />
          </motion.button>
        </form>

        <p className="mt-7 text-sm font-medium">
          New? <a href="#" className="font-bold underline decoration-[3px] underline-offset-4 hover:bg-[#ffe14d]">Make an account →</a>
        </p>
      </motion.div>

      <div aria-live="polite" role="status">
        <AnimatePresence>
          {f.submitted && (
            <motion.div
              initial={{ opacity: 0, x: still ? 0 : 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: still ? 0 : 40 }}
              transition={{ type: 'spring', duration: 0.3, bounce: 0.3 }}
              className="fixed bottom-24 right-5 z-20 flex items-center gap-3 border-[3px] border-black bg-[#a3e635] px-4 py-3 font-bold uppercase shadow-[5px_5px_0_#000]"
            >
              ✓ You’re in
              <button type="button" onClick={f.dismiss} className="cursor-pointer border-2 border-black bg-white px-2 text-xs hover:bg-[#ffe14d]">
                X
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
