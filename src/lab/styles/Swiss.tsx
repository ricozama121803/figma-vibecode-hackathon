import { motion } from 'motion/react'
import { EyeIcon, Toast, useLoginForm, useRise } from './shared'

/** 01 Minimalist / Swiss: strict grid, whitespace, neutral + one accent, no shadows. */
export default function SwissStyle() {
  const f = useLoginForm()
  const rise = useRise()
  const field =
    'h-11 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm outline-none transition-colors placeholder:text-neutral-400 hover:border-neutral-300 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5'

  return (
    <main className="min-h-dvh bg-white font-inter text-neutral-900">
      <header className="flex h-14 items-center justify-between border-b border-neutral-200 px-6">
        <span className="text-sm font-semibold tracking-tight">mello</span>
        <a href="#" className="text-sm text-neutral-500 transition-colors hover:text-neutral-900">Docs</a>
      </header>

      <div className="mx-auto grid max-w-5xl gap-12 px-6 py-16 md:grid-cols-12 md:py-28">
        <motion.div {...rise(0)} className="md:col-span-5">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#ff4f00]">01 — Sign in</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-[-0.04em] md:text-5xl">
            Pick up exactly
            <br />
            where you left off.
          </h1>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-neutral-500">
            Your projects, people and notes. Nothing more.
          </p>
        </motion.div>

        <motion.form {...rise(0.08)} onSubmit={f.onSubmit} className="grid gap-5 md:col-span-5 md:col-start-8">
          <label className="grid gap-2 text-sm font-medium">
            Email
            <input type="email" required autoComplete="email" placeholder="you@company.com" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            <span className="flex justify-between">
              Password
              <a href="#" className="font-normal text-neutral-500 hover:text-neutral-900">Forgot?</a>
            </span>
            <div className="relative">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-10`} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-1 grid w-9 cursor-pointer place-items-center text-neutral-400 hover:text-neutral-900 [&_svg]:w-4">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>
          <button type="submit" disabled={!f.isReady} className="mt-2 h-11 cursor-pointer rounded-md bg-neutral-900 text-sm font-medium text-white transition-colors hover:bg-neutral-700 active:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400">
            Continue
          </button>
          <div className="border-t border-neutral-200 pt-5 text-sm text-neutral-500">
            No account? <a href="#" className="text-neutral-900 underline underline-offset-4">Create one</a>
          </div>
        </motion.form>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-md border border-neutral-200 bg-white px-4 py-2.5 text-sm" closeClassName="text-neutral-500 hover:text-neutral-900">
        <span className="size-2 rounded-full bg-[#ff4f00]" /> Signed in
      </Toast>
    </main>
  )
}
