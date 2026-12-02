import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, LockIcon, MailIcon, Toast, useLoginForm, useRise } from './shared'

/** 12 Neumorphism: monochrome surface, paired light/dark soft shadows, raised vs inset controls. */
const raised = 'shadow-[9px_9px_16px_#a3b1c6,-9px_-9px_16px_#ffffff]'
const inset = 'shadow-[inset_5px_5px_10px_#a3b1c6,inset_-5px_-5px_10px_#ffffff]'

export default function NeumorphStyle() {
  const f = useLoginForm()
  const rise = useRise()
  const still = useReducedMotion() ?? false
  const well = `flex h-13 items-center gap-3 rounded-2xl bg-[#e0e5ec] px-4 ${inset} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#4b70e2]`

  return (
    <main className="grid min-h-dvh place-items-center bg-[#e0e5ec] px-5 py-16 font-inter text-[#3d4468]">
      <motion.div {...rise(0)} className={`w-full max-w-sm rounded-[32px] bg-[#e0e5ec] p-8 ${raised}`}>
        <div className={`mx-auto grid size-20 place-items-center rounded-full bg-[#e0e5ec] text-2xl font-bold text-[#4b70e2] ${raised}`}>m</div>
        <h1 className="mt-6 text-center text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-center text-sm text-[#6b7393]">Sign in to mello</p>

        <form onSubmit={f.onSubmit} className="mt-8 grid gap-5">
          <label className={well}>
            <span className="w-5 shrink-0 text-[#8a93b3]"><MailIcon /></span>
            <input aria-label="Email" type="email" required autoComplete="email" placeholder="Email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className="h-13 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8a93b3]" />
          </label>
          <label className={well}>
            <span className="w-5 shrink-0 text-[#8a93b3]"><LockIcon /></span>
            <input aria-label="Password" type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className="h-13 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8a93b3]" />
            <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#e0e5ec] text-[#6b7393] ${f.showPassword ? inset : 'shadow-[3px_3px_6px_#a3b1c6,-3px_-3px_6px_#ffffff]'} [&_svg]:w-4`}>
              <EyeIcon open={f.showPassword} />
            </button>
          </label>

          <motion.button
            type="submit"
            disabled={!f.isReady}
            whileTap={f.isReady && !still ? { scale: 0.98 } : undefined}
            className={`mt-3 h-13 cursor-pointer rounded-2xl bg-[#e0e5ec] text-sm font-bold text-[#4b70e2] transition-shadow ${raised} active:shadow-[inset_5px_5px_10px_#a3b1c6,inset_-5px_-5px_10px_#ffffff] hover:shadow-[6px_6px_12px_#a3b1c6,-6px_-6px_12px_#ffffff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4b70e2] disabled:cursor-not-allowed disabled:text-[#9aa2bf] disabled:shadow-[3px_3px_6px_#a3b1c6,-3px_-3px_6px_#ffffff]`}
          >
            Sign in
          </motion.button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6b7393]">
          No account? <a href="#" className="font-semibold text-[#4b70e2] hover:underline">Sign up</a>
        </p>
      </motion.div>

      <Toast show={f.submitted} onClose={f.dismiss} className={`rounded-2xl bg-[#e0e5ec] px-5 py-3 text-sm font-semibold ${raised}`} closeClassName="text-[#4b70e2]">
        ✓ Signed in
      </Toast>
    </main>
  )
}
