import { useState, type FormEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import {
  DANCE_MOVES,
  FEATURED_CONCERTS,
  loadAvatarConfig,
  loadCompletedJourneySteps,
  loadTickets,
  saveAvatarConfig,
  type AvatarConfig,
} from '../lib/holoState'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import JourneyBar from '../ui/JourneyBar'
import HoloAvatar from './HoloAvatar'

/** /concert: guided 2-step check-in to join a concert by code or minted pass. */
export default function ConcertPage() {
  const still = useReducedMotion() ?? false
  const [step, setStep] = useState<1 | 2>(1)
  const [code, setCode] = useState('')
  const [tickets] = useState(() => loadTickets().filter((t) => t.status === 'owned'))
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatarConfig())
  const [completed] = useState(() => loadCompletedJourneySteps())

  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)

  function pickCode(c: string) {
    setCode(c)
    setStep(2)
  }

  function updateMove(dance: AvatarConfig['dance']) {
    const next = { ...avatar, dance }
    setAvatar(next)
    saveAvatarConfig(next)
  }

  function go(e: FormEvent) {
    e.preventDefault()
    if (clean.length === 6) window.location.assign(`/c/${clean}`)
  }

  return (
    <main className="relative isolate min-h-dvh overflow-x-hidden px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] font-dm text-[#161616] sm:px-6">
      <LiquidField />
      <div aria-hidden className="rv-grain" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo />
          HOLOSTAGE
        </a>
        <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase">
          <a href="/tickets" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            Tickets
          </a>
          <a href="/dj" className="rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]">
            Host a concert →
          </a>
        </div>
      </header>

      <JourneyBar current="concert" completed={completed} hint="Final step · Check in and enter the live crowd" />

      <section className="relative z-10 mx-auto mt-8 w-full max-w-xl">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]">Step {step} of 2 · Live Concert Check-In</p>
        <h1 className="rv-head mt-2 text-[clamp(3.2rem,14vw,5.8rem)] italic leading-[0.78]">
          Got a <span className="rv-outline">code?</span>
        </h1>

        <div className="mt-6 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-5 shadow-[8px_8px_0_#161616] backdrop-blur sm:p-6">
          <div className="flex items-center justify-between border-b-2 border-[#161616]/15 pb-3 text-[0.62rem] font-bold uppercase">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 ${step === 1 ? 'bg-[#161616] text-[#d7ff54]' : 'bg-[#d7ff54]'}`}
              >
                {step > 1 ? '✓ 1. Pick Show' : '1. Pick Show'}
              </button>
              <button
                type="button"
                disabled={clean.length !== 6}
                onClick={() => clean.length === 6 && setStep(2)}
                className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 disabled:opacity-40 ${step === 2 ? 'bg-[#161616] text-[#d7ff54]' : 'bg-white'}`}
              >
                2. Avatar Check &amp; Enter
              </button>
            </div>
            <span className="opacity-60">{step}/2</span>
          </div>

          {step === 1 && (
            <div className="mt-5 space-y-5">
              {tickets.length > 0 && (
                <div>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Quick Check-In · From Your Ticket Wallet</p>
                  <div className="mt-2 grid gap-2">
                    {tickets.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => pickCode(t.concertCode)}
                        className="flex cursor-pointer items-center justify-between rounded-2xl border-2 border-[#161616] bg-[#d7ff54] p-3 text-left transition-transform hover:-translate-y-0.5"
                      >
                        <div>
                          <p className="font-cond text-xl font-black uppercase italic leading-none">{t.concertTitle}</p>
                          <p className="mt-1 text-[0.65rem] font-bold uppercase opacity-75">
                            {t.tier} · {t.serial}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#161616] px-3 py-1.5 text-[0.6rem] font-bold uppercase text-[#d7ff54]">
                          Use {t.concertCode} →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Or Type a 6-Character Room Code</p>
                <p className="mt-1 text-xs text-black/70">Scan the QR on the big screen, or enter the code shared by the DJ.</p>
                <input
                  autoFocus
                  value={clean}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ABC123"
                  aria-label="Concert code"
                  autoCapitalize="characters"
                  autoComplete="off"
                  className="mt-3 h-16 w-full rounded-full border-2 border-[#161616] bg-white px-6 text-center font-cond text-4xl font-black uppercase italic tracking-[0.2em] outline-none placeholder:text-black/25"
                />
              </div>

              <div>
                <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-black/55">Featured Show Codes</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {FEATURED_CONCERTS.map((ev) => (
                    <button
                      key={ev.code}
                      type="button"
                      onClick={() => pickCode(ev.code)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-3 py-1 text-[0.6rem] font-bold uppercase hover:bg-[#9aece6]"
                    >
                      {ev.code} · {ev.title}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={clean.length !== 6}
                onClick={() => setStep(2)}
                className="flex h-14 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-none"
              >
                Continue to Step 2: Avatar Check
                <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
                  <Arrow className="w-5" />
                </i>
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={go} className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-2xl border-2 border-[#161616] bg-white p-3">
                <div>
                  <p className="text-[0.58rem] font-bold uppercase tracking-wider opacity-60">Selected Room</p>
                  <p className="font-cond text-3xl font-black uppercase italic leading-none">Code {clean}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.6rem] font-bold uppercase hover:bg-black/5"
                >
                  Change Code
                </button>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border-2 border-[#161616] bg-white p-3">
                <HoloAvatar id="concert-preview" seed="concert" avatar={avatar} still={still} className="w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase">Your Crowd Avatar</p>
                  <p className="truncate text-xs opacity-70">
                    {avatar.outfit} · {avatar.hair} · {avatar.accessory}
                  </p>
                </div>
                <a href="/studio?tab=avatar" className="shrink-0 rounded-full bg-[#161616] px-3 py-1.5 text-[0.6rem] font-bold uppercase text-white">
                  Edit
                </a>
              </div>

              <div>
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Quick Opening Move</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {DANCE_MOVES.filter((d) => !d.locked).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateMove(d.id)}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 text-[0.6rem] font-bold uppercase ${avatar.dance === d.id ? 'bg-[#d7ff54]' : 'bg-white'}`}
                    >
                      {d.emoji} {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-14 cursor-pointer rounded-full border-2 border-[#161616] bg-white px-5 text-[0.7rem] font-bold uppercase"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  className="flex h-14 flex-1 cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616]"
                >
                  Enter Room {clean}
                  <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
                    <Arrow className="w-5" />
                  </i>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
