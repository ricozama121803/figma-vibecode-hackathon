import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, useLoginForm, useRise } from './shared'

/** 04 Skeuomorphism: brushed metal panel, recessed fields, glossy button, physical toggle. Light from top. */
export default function SkeuoStyle() {
  const f = useLoginForm()
  const rise = useRise()
  const still = useReducedMotion() ?? false
  const [remember, setRemember] = useState(true)

  const well =
    'flex h-12 items-center rounded-lg border border-black/40 bg-gradient-to-b from-[#1b1d22] to-[#2a2d34] px-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.7),0_1px_0_rgba(255,255,255,0.25)] focus-within:ring-2 focus-within:ring-amber-300/70'

  return (
    <main className="grid min-h-dvh place-items-center bg-[#3b2f28] bg-[radial-gradient(circle_at_30%_20%,#5a4638,transparent_60%),repeating-linear-gradient(45deg,rgba(0,0,0,0.06)_0_2px,transparent_2px_6px)] px-5 py-16 font-inter">
      <motion.div
        {...rise(0, 20)}
        className="w-full max-w-sm rounded-2xl border border-black/50 bg-[linear-gradient(180deg,#e9ebee_0%,#c9cdd3_50%,#b5bac1_100%)] p-1.5 shadow-[0_20px_40px_rgba(0,0,0,0.55),inset_0_1px_0_white]"
      >
        <div className="rounded-xl bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.08)_0_1px,transparent_1px_3px)] p-6">
          {/* Screws */}
          <div className="mb-5 flex items-center justify-between">
            <span className="size-3 rounded-full bg-gradient-to-br from-white to-neutral-500 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)]" />
            <span className="rounded-md border border-black/30 bg-gradient-to-b from-[#2c2f36] to-[#16181c] px-3 py-1 font-mono-dev text-xs tracking-[0.3em] text-amber-300 shadow-[inset_0_1px_3px_black] [text-shadow:0_0_6px_rgba(252,211,77,0.7)]">
              MELLO
            </span>
            <span className="size-3 rounded-full bg-gradient-to-br from-white to-neutral-500 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.3)]" />
          </div>

          <h1 className="text-center text-xl font-bold text-neutral-800 [text-shadow:0_1px_0_rgba(255,255,255,0.8)]">Welcome back</h1>

          <form onSubmit={f.onSubmit} className="mt-6 grid gap-4">
            <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-700 [text-shadow:0_1px_0_white]">
              Email
              <div className={well}>
                <input type="email" required autoComplete="email" placeholder="you@example.com" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm normal-case tracking-normal text-amber-100 outline-none placeholder:text-neutral-500 [text-shadow:none]" />
              </div>
            </label>
            <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-700 [text-shadow:0_1px_0_white]">
              Password
              <div className={well}>
                <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="••••••••" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm normal-case tracking-normal text-amber-100 outline-none placeholder:text-neutral-500 [text-shadow:none]" />
                <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="grid size-8 cursor-pointer place-items-center text-neutral-400 hover:text-amber-200 [&_svg]:w-[18px]">
                  <EyeIcon open={f.showPassword} />
                </button>
              </div>
            </label>

            {/* Physical toggle switch */}
            <button type="button" role="switch" aria-checked={remember} onClick={() => setRemember((r) => !r)} className="flex cursor-pointer items-center gap-3 text-sm font-medium text-neutral-700 [text-shadow:0_1px_0_white]">
              <span className={`relative h-7 w-12 rounded-full border border-black/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] transition-colors ${remember ? 'bg-gradient-to-b from-emerald-600 to-emerald-400' : 'bg-gradient-to-b from-neutral-500 to-neutral-400'}`}>
                <motion.span
                  className="absolute top-0.5 left-0.5 size-[22px] rounded-full border border-black/30 bg-gradient-to-b from-white to-neutral-300 shadow-[0_2px_3px_rgba(0,0,0,0.5)]"
                  animate={{ x: remember ? 20 : 0 }}
                  transition={still ? { duration: 0 } : { type: 'spring', duration: 0.25, bounce: 0.3 }}
                />
              </span>
              Remember me
            </button>

            <motion.button
              type="submit"
              disabled={!f.isReady}
              whileTap={f.isReady && !still ? { y: 2 } : undefined}
              className="mt-2 h-12 cursor-pointer rounded-lg border border-[#0b3a6b] bg-[linear-gradient(180deg,#6cb2ff_0%,#2a7ae2_50%,#1a62c4_51%,#2f86ee_100%)] text-sm font-bold text-white shadow-[0_3px_0_#0b3a6b,0_6px_10px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.6)] [text-shadow:0_-1px_0_rgba(0,0,0,0.4)] active:shadow-[0_1px_0_#0b3a6b,inset_0_2px_4px_rgba(0,0,0,0.35)] disabled:cursor-not-allowed disabled:border-neutral-500 disabled:bg-[linear-gradient(180deg,#d4d7dc,#a9aeb5)] disabled:text-neutral-500 disabled:shadow-none disabled:[text-shadow:none]"
            >
              Sign in
            </motion.button>
          </form>
        </div>
      </motion.div>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-lg border border-black/40 bg-gradient-to-b from-[#2c2f36] to-[#16181c] px-4 py-2.5 font-mono-dev text-sm text-amber-300 shadow-xl" closeClassName="rounded border border-black/40 bg-gradient-to-b from-neutral-200 to-neutral-400 px-2 text-xs text-neutral-800">
        ● SIGNED IN
      </Toast>
    </main>
  )
}
