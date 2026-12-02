import { motion } from 'motion/react'
import { EyeIcon, Toast, useLoginForm, useRise } from './shared'

/** 15 Flat Design: solid colors, simple 2D shapes, no shadows or textures, hierarchy via size/weight/color. */
export default function FlatStyle() {
  const f = useLoginForm()
  const rise = useRise()
  const field =
    'h-12 w-full rounded-lg bg-[#eef2f7] px-4 text-base text-[#1e293b] outline-none placeholder:text-[#94a3b8] focus:bg-white focus:outline focus:outline-2 focus:outline-[#3b82f6]'

  return (
    <main className="grid min-h-dvh font-inter md:grid-cols-[1.1fr_1fr]">
      {/* Flat illustration panel */}
      <section className="relative flex flex-col justify-end overflow-hidden bg-[#3b82f6] p-8 text-white md:p-14" aria-label="mello">
        <div aria-hidden className="absolute -right-10 top-10 size-56 rounded-full bg-[#60a5fa]" />
        <div aria-hidden className="absolute right-28 top-40 size-24 rounded-full bg-[#fbbf24]" />
        <div aria-hidden className="absolute -bottom-16 -left-10 size-72 rounded-[40%] bg-[#2563eb]" />
        <div aria-hidden className="absolute bottom-24 right-12 h-16 w-40 rounded-full bg-[#34d399]" />
        <span className="relative text-lg font-bold">mello</span>
        <h1 className="relative mt-24 text-4xl font-extrabold leading-tight md:mt-40 md:text-5xl">
          Simple tools
          <br />
          for busy teams.
        </h1>
      </section>

      <section className="flex items-center bg-white px-6 py-14 md:px-14">
        <motion.form {...rise(0)} onSubmit={f.onSubmit} className="grid w-full max-w-sm gap-5">
          <div>
            <h2 className="text-3xl font-extrabold text-[#1e293b]">Log in</h2>
            <p className="mt-1 text-[#64748b]">Welcome back! Enter your details.</p>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold text-[#334155]">
            Email
            <input type="email" required autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-[#334155]">
            Password
            <div className="relative">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="••••••••" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-12`} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-1.5 grid w-9 cursor-pointer place-items-center rounded-md text-[#64748b] hover:bg-[#dbeafe] hover:text-[#2563eb] [&_svg]:w-5">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>
          <button type="submit" disabled={!f.isReady} className="mt-2 h-12 cursor-pointer rounded-lg bg-[#3b82f6] text-base font-bold text-white transition-colors hover:bg-[#2563eb] active:bg-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6] disabled:cursor-not-allowed disabled:bg-[#cbd5e1]">
            Log in
          </button>
          <button type="button" className="h-12 cursor-pointer rounded-lg bg-[#fbbf24] text-base font-bold text-[#1e293b] transition-colors hover:bg-[#f59e0b]">
            Create account
          </button>
        </motion.form>
      </section>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-lg bg-[#34d399] px-4 py-3 font-bold text-[#064e3b]" closeClassName="rounded-md bg-[#064e3b] px-2 py-1 text-xs text-white">
        Logged in!
      </Toast>
    </main>
  )
}
