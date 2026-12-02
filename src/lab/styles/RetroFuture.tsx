import { motion, useReducedMotion } from 'motion/react'
import { EyeIcon, Toast, easeOut, useLoginForm } from './shared'

/** 13 Retro Futurism: 80s arcade neon, striped sunset sun, perspective grid, pixel type, scanlines. */
export default function RetroFutureStyle() {
  const f = useLoginForm()
  const still = useReducedMotion() ?? false
  const field =
    'h-12 w-full border-2 border-[#ff71ce] bg-[#1a0b2e]/80 px-3 font-mono-dev text-sm text-[#fdf4ff] outline-none placeholder:text-[#b967ff]/60 focus:border-[#01cdfe] focus:shadow-[0_0_16px_#01cdfe]'

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[linear-gradient(#0d0221_0%,#261447_55%,#ff2a6d_100%)] px-5 py-16 font-inter text-white">
      {/* Sun */}
      <div
        aria-hidden
        className="absolute left-[calc(50%-9rem)] top-[18%] size-72 rounded-full bg-[linear-gradient(#fffb96,#ff71ce_70%)] opacity-90"
        style={{
          maskImage:
            'linear-gradient(black 52%, transparent 52% 56%, black 56% 64%, transparent 64% 69%, black 69% 77%, transparent 77% 83%, black 83%)',
        }}
      />
      {/* Grid floor */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[45%] [perspective:300px]">
        <div className="absolute inset-x-[-50%] top-0 h-[200%] origin-top overflow-hidden opacity-60 [transform:rotateX(60deg)]">
          <motion.div
            className="absolute inset-x-0 -top-[60px] bottom-0 bg-[linear-gradient(#01cdfe_2px,transparent_2px),linear-gradient(90deg,#01cdfe_2px,transparent_2px)] bg-[size:60px_60px]"
            animate={still ? undefined : { y: [0, 60] }}
            transition={{ duration: 2, ease: 'linear', repeat: Infinity }}
          />
        </div>
      </div>
      {/* Scanlines + grain */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(transparent_0_2px,rgba(0,0,0,0.25)_2px_3px)]" />

      <motion.div
        initial={{ opacity: 0, scale: still ? 1 : 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: easeOut }}
        className="relative w-full max-w-sm border-4 border-[#01cdfe] bg-[#0d0221]/85 p-7 shadow-[0_0_0_4px_#0d0221,0_0_40px_#01cdfe80]"
      >
        <h1 className="text-center font-pixel text-xl leading-relaxed text-[#fffb96] [text-shadow:3px_3px_0_#ff2a6d]">
          MELLO
          <br />
          <span className="text-xs text-[#01cdfe] [text-shadow:none]">PLAYER 1 · LOGIN</span>
        </h1>

        <form onSubmit={f.onSubmit} className="mt-7 grid gap-4">
          <label className="grid gap-1.5 font-pixel text-[10px] text-[#ff71ce]">
            EMAIL
            <input type="email" required autoComplete="email" placeholder="player@arcade.net" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={field} />
          </label>
          <label className="grid gap-1.5 font-pixel text-[10px] text-[#ff71ce]">
            PASSWORD
            <div className="relative">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="••••••" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={`${field} pr-11`} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="absolute inset-y-0 right-1 grid w-9 cursor-pointer place-items-center text-[#b967ff] hover:text-[#01cdfe] [&_svg]:w-5">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>
          <motion.button
            type="submit"
            disabled={!f.isReady}
            whileTap={f.isReady && !still ? { y: 3 } : undefined}
            className="mt-3 h-13 cursor-pointer border-b-4 border-[#a8005a] bg-[#ff2a6d] font-pixel text-xs text-white shadow-[0_0_24px_#ff2a6d] hover:bg-[#ff4d85] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fffb96] disabled:cursor-not-allowed disabled:border-[#3a2a55] disabled:bg-[#2a1b44] disabled:text-[#7a6a99] disabled:shadow-none"
          >
            {f.isReady ? 'PRESS START' : 'INSERT COIN'}
          </motion.button>
        </form>
      </motion.div>

      <Toast show={f.submitted} onClose={f.dismiss} className="border-2 border-[#fffb96] bg-[#0d0221] px-4 py-3 font-pixel text-[10px] text-[#fffb96] shadow-[0_0_20px_#fffb9660]" closeClassName="text-[#ff71ce] hover:text-white" closeLabel="X">
        HIGH SCORE! YOU'RE IN
      </Toast>
    </main>
  )
}
