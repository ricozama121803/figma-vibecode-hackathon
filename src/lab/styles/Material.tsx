import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { EyeIcon, Toast, useLoginForm, useRise } from './shared'

/** 08 Material Design 3: tonal surfaces, outlined fields with floating labels, pill buttons. */
function OutlinedField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="group relative">
      {children}
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-[#fef7ff] px-1 text-base text-[#49454f] transition-all duration-150 ease-out group-focus-within:top-0 group-focus-within:text-xs group-focus-within:text-[#6750a4] group-has-[input:not(:placeholder-shown)]:top-0 group-has-[input:not(:placeholder-shown)]:text-xs">
        {label}
      </span>
    </div>
  )
}

export default function MaterialStyle() {
  const f = useLoginForm()
  const rise = useRise()
  const input =
    'h-14 w-full rounded-[4px] border border-[#79747e] bg-transparent px-4 text-base text-[#1d1b20] outline-none transition-colors placeholder:text-transparent hover:border-[#1d1b20] focus:border-2 focus:border-[#6750a4]'

  return (
    <main className="min-h-dvh bg-[#fef7ff] font-roboto text-[#1d1b20]">
      <header className="flex h-16 items-center gap-4 px-4">
        <span className="grid size-10 place-items-center rounded-full bg-[#eaddff] font-medium text-[#21005d]">m</span>
        <span className="text-[22px]">mello</span>
      </header>

      <div className="grid place-items-center px-4 py-10">
        <motion.div {...rise(0)} className="w-full max-w-md rounded-[28px] bg-[#f3edf7] p-6 sm:p-8">
          <h1 className="text-[32px] leading-10">Sign in</h1>
          <p className="mt-2 text-sm tracking-[0.25px] text-[#49454f]">Use your mello account</p>

          <form onSubmit={f.onSubmit} className="mt-8 grid gap-6">
            <OutlinedField label="Email">
              <input type="email" required autoComplete="email" placeholder="Email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={input} />
            </OutlinedField>
            <OutlinedField label="Password">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="Password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${input} pr-14`} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute right-1 top-1/2 grid size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[#49454f] transition-colors hover:bg-[#1d1b20]/8 [&_svg]:w-6">
                <EyeIcon open={f.showPassword} />
              </button>
            </OutlinedField>

            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" defaultChecked className="size-[18px] accent-[#6750a4]" />
              Show me as online
            </label>

            <div className="mt-2 flex items-center justify-between">
              <a href="#" className="rounded-full px-3 py-2.5 text-sm font-medium tracking-[0.1px] text-[#6750a4] transition-colors hover:bg-[#6750a4]/8">
                Create account
              </a>
              <button type="submit" disabled={!f.isReady} className="h-10 cursor-pointer rounded-full bg-[#6750a4] px-6 text-sm font-medium tracking-[0.1px] text-white transition-shadow hover:shadow-[0_1px_3px_1px_rgba(0,0,0,0.15)] active:shadow-none disabled:cursor-not-allowed disabled:bg-[#1d1b20]/12 disabled:text-[#1d1b20]/38">
                Next
              </button>
            </div>
          </form>
        </motion.div>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="rounded-[4px] bg-[#322f35] py-3.5 pl-4 pr-2 text-sm text-[#f5eff7] shadow-[0_4px_8px_3px_rgba(0,0,0,0.15)]" closeClassName="rounded-full px-3 py-1.5 font-medium text-[#d0bcff] hover:bg-white/8" closeLabel="Dismiss">
        Signed in successfully
      </Toast>
    </main>
  )
}
