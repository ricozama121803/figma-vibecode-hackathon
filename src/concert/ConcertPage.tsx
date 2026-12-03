import { useState, type FormEvent } from 'react'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'

/** /concert: join a concert by its code, or go host one. */
export default function ConcertPage() {
  const [code, setCode] = useState('')
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

  function go(e: FormEvent) {
    e.preventDefault()
    if (clean.length === 6) window.location.assign(`/c/${clean}`)
  }

  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-5 font-dm text-[#161616]">
      <LiquidField />
      <div aria-hidden className="rv-grain" />
      <a href="/" className="absolute left-5 top-[max(1.25rem,env(safe-area-inset-top))] z-10 flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
        <WaveLogo />
        HOLOSTAGE
      </a>
      <form onSubmit={go} className="relative z-10 w-full max-w-md">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]">Live concerts</p>
        <h1 className="rv-head mt-4 text-[clamp(3.4rem,16vw,6.5rem)] italic leading-[0.78]">
          Got a
          <span className="rv-outline block">code?</span>
        </h1>
        <p className="mt-5 max-w-xs text-sm leading-relaxed">Scan the QR on the big screen, or type the 6-character code the DJ is showing.</p>
        <input
          autoFocus
          value={clean}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ABC123"
          aria-label="Concert code"
          autoCapitalize="characters"
          autoComplete="off"
          className="mt-8 h-16 w-full rounded-full border-2 border-[#161616] bg-white/60 px-6 text-center font-cond text-4xl font-black uppercase italic tracking-[0.2em] outline-none backdrop-blur placeholder:text-black/25 focus:bg-white"
        />
        <button
          type="submit"
          disabled={clean.length !== 6}
          className="mt-3 flex h-14 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-none"
        >
          Join the concert
          <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
            <Arrow className="w-5" />
          </i>
        </button>
        <p className="mt-6 text-center text-sm">
          DJ or host?{' '}
          <a href="/dj" className="font-bold underline underline-offset-4">
            Host your own concert →
          </a>
        </p>
      </form>
    </main>
  )
}
