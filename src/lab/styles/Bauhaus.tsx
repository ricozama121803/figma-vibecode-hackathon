import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, easeOut, useLoginForm } from './shared'

/** 11 Bauhaus: form follows function, flat primary-color geometry, geometric sans. */
export default function BauhausStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false
  const shape = (delay: number) => ({
    initial: { opacity: 0, scale: still ? 1 : 0.6 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.4, ease: easeOut, delay },
  })
  const field = 'h-12 w-full border-2 border-black bg-white px-3 text-base outline-none focus:border-[#1d4ed8] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[#1d4ed8]'

  return (
    <main className="grid min-h-dvh bg-[#f2ede4] font-jost text-black md:grid-cols-2">
      {/* Composition */}
      <section className="relative hidden overflow-hidden border-r-2 border-black md:block" aria-hidden>
        <motion.div {...shape(0)} className="absolute left-[12%] top-[10%] size-64 rounded-full bg-[#e63022]" />
        <motion.div {...shape(0.08)} className="absolute bottom-[14%] left-[8%] size-48 bg-[#1d4ed8]" />
        <motion.div {...shape(0.16)} className="absolute bottom-[8%] right-[10%] size-56 bg-[#f6c90e] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
        <div className="absolute left-0 right-0 top-1/2 h-2 bg-black" />
        <div className="absolute bottom-0 left-[62%] top-0 w-2 bg-black" />
        <p className="absolute right-8 top-8 text-right text-sm font-medium uppercase tracking-[0.3em]">
          Form
          <br />
          follows
          <br />
          function
        </p>
      </section>

      <section className="flex flex-col justify-center px-6 py-16 md:px-16">
        <div className="mb-8 flex gap-2" aria-hidden>
          <span className="size-5 rounded-full bg-[#e63022]" />
          <span className="size-5 bg-[#1d4ed8]" />
          <span className="size-5 bg-[#f6c90e] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
        </div>
        <h1 className="text-6xl font-bold uppercase leading-[0.9] tracking-tight">
          Mello
          <br />
          Sign in
        </h1>

        <form onSubmit={f.onSubmit} className="mt-10 grid max-w-sm gap-5">
          <label className="grid gap-1.5 text-sm font-medium uppercase tracking-widest">
            Email
            <input type="email" required autoComplete="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium uppercase tracking-widest">
            Password
            <div className="flex">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={field} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="grid w-12 shrink-0 cursor-pointer place-items-center border-2 border-l-0 border-black bg-[#f6c90e] hover:bg-[#e63022] hover:text-white [&_svg]:w-5">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>
          <button type="submit" disabled={!f.isReady} className="mt-2 flex h-14 cursor-pointer items-center justify-between bg-[#1d4ed8] px-5 text-base font-bold uppercase tracking-widest text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500">
            Enter <span className="size-4 rounded-full bg-white" />
          </button>
          <a href="#" className="text-sm font-medium uppercase tracking-widest underline decoration-2 underline-offset-4 hover:text-[#e63022]">Create account</a>
        </form>
      </section>

      <Toast show={f.submitted} onClose={f.dismiss} className="border-2 border-black bg-white px-4 py-3 font-medium uppercase tracking-widest" closeClassName="bg-black px-2 py-1 text-xs text-white">
        <span className="size-4 rounded-full bg-[#e63022]" /> Welcome
      </Toast>
    </main>
  )
}
