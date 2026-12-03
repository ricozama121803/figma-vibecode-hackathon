import { useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { LIVE_SHOW_ID, shows } from '../data/concert'
import { createPoster, myPosterId } from '../lib/posters'

/** /pass: where the QR code lands. Pick a name + show, get your poster. */
export default function PassPage() {
  const still = useReducedMotion() ?? false
  const [name, setName] = useState('')
  const [showId, setShowId] = useState(LIVE_SHOW_ID)
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const existing = myPosterId()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setStatus('saving')
    try {
      const poster = await createPoster(name, showId)
      localStorage.setItem('holostage:name', name.trim().slice(0, 24))
      window.location.assign(`/p/${poster.id}`)
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#05030f] px-5 pb-10 pt-8 font-inter text-white">
      <div aria-hidden className="absolute -left-32 -top-32 size-96 rounded-full bg-[#5ef2ff]/15 blur-[100px]" />
      <div aria-hidden className="absolute -right-32 top-40 size-96 rounded-full bg-[#ff4fd8]/15 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: still ? 0 : 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative mx-auto max-w-md"
      >
        <a href="/" className="flex items-center gap-2 font-display text-base font-black">
          <span className="grid size-7 place-items-center rounded-lg bg-[linear-gradient(135deg,#5ef2ff,#a78bfa,#ff4fd8)] text-xs text-[#05030f]">H</span>
          HOLOSTAGE
        </a>

        <h1 className="mt-10 font-display text-4xl font-black leading-[1.02]">
          Claim your{' '}
          <span className="bg-[linear-gradient(100deg,#5ef2ff,#a78bfa_45%,#ff4fd8)] bg-clip-text text-transparent">holo-pass</span>
        </h1>
        <p className="mt-3 text-white/60">Get a personal concert poster you can share in one tap. Takes 5 seconds.</p>

        {existing && (
          <a href={`/p/${existing}`} className="mt-5 block rounded-2xl border border-[#5ef2ff]/30 bg-[#5ef2ff]/10 px-4 py-3 text-sm text-[#a5f7ff] hover:bg-[#5ef2ff]/15">
            You already have a pass → <span className="font-semibold underline">view it</span>
          </a>
        )}

        <form onSubmit={onSubmit} className="mt-8 grid gap-6">
          <label className="grid gap-2 text-sm font-semibold">
            Your name (shown on the poster)
            <input
              autoFocus
              required
              maxLength={32}
              autoComplete="nickname"
              placeholder="e.g. Ricky"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-14 rounded-2xl border border-white/15 bg-white/5 px-4 text-lg outline-none transition-[border-color,box-shadow] placeholder:text-white/30 focus:border-[#5ef2ff] focus:shadow-[0_0_0_4px_rgba(94,242,255,0.15)]"
            />
          </label>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">Pick your show</legend>
            {shows.map((s) => {
              const soldOut = s.id !== LIVE_SHOW_ID
              return (
              <label
                key={s.id}
                className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#5ef2ff] ${
                  soldOut ? 'cursor-not-allowed border-white/5 opacity-40' : showId === s.id ? 'cursor-pointer border-[#5ef2ff] bg-white/[0.07]' : 'cursor-pointer border-white/10 hover:border-white/25'
                }`}
              >
                <input type="radio" name="show" value={s.id} disabled={soldOut} checked={showId === s.id} onChange={() => setShowId(s.id)} className="sr-only" />
                <span className={`size-10 shrink-0 rounded-xl bg-gradient-to-br ${s.hue}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.artist}</span>
                  <span className="block truncate text-xs text-white/50">
                    {s.date} · {s.city}
                  </span>
                </span>
                {soldOut ? (
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/70">Sold out</span>
                ) : (
                  <span className={`size-5 rounded-full border-2 ${showId === s.id ? 'border-[#5ef2ff] bg-[#5ef2ff] shadow-[inset_0_0_0_3px_#05030f]' : 'border-white/30'}`} />
                )}
              </label>
              )
            })}
          </fieldset>

          <button
            type="submit"
            disabled={!name.trim() || status === 'saving'}
            className="h-14 cursor-pointer rounded-full bg-[linear-gradient(100deg,#5ef2ff,#a78bfa,#ff4fd8)] text-base font-bold text-[#05030f] shadow-[0_0_30px_rgba(167,139,250,0.45)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {status === 'saving' ? 'Printing your pass…' : 'Get my holo-pass'}
          </button>
          {status === 'error' && <p className="text-center text-sm text-[#ff8be6]">Couldn’t save that. Check your connection and try again.</p>}
        </form>
      </motion.div>
    </main>
  )
}
