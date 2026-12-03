import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { toBlob } from 'html-to-image'
import Poster from './Poster'
import { getPoster, myPosterId, type Poster as PosterData } from '../lib/posters'
import { shows } from '../data/concert'

/** /p/:id: a fan's poster, with one-tap sharing. Public, so shared links work for anyone. */
export default function PosterPage({ id }: { id: string }) {
  const still = useReducedMotion() ?? false
  const [poster, setPoster] = useState<PosterData | null | undefined>(undefined)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const isMine = myPosterId() === id
  const url = window.location.href

  useEffect(() => {
    getPoster(id).then(setPoster)
  }, [id])

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 2200)
    return () => clearTimeout(t)
  }, [note])

  const show = poster ? (shows.find((s) => s.id === poster.show_id) ?? shows[0]) : null
  const shareText = poster && show ? `${poster.name} is going to ${show.artist} live in hologram 🔮 Get your holo-pass:` : ''

  async function renderImage() {
    if (!ref.current) return null
    return toBlob(ref.current, { pixelRatio: 2, cacheBust: true })
  }

  async function share() {
    setBusy(true)
    try {
      const blob = await renderImage().catch(() => null)
      const file = blob ? new File([blob], 'holostage-pass.png', { type: 'image/png' }) : null
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My HOLOSTAGE holo-pass', text: `${shareText} ${url}` })
      } else if (navigator.share) {
        await navigator.share({ title: 'My HOLOSTAGE holo-pass', text: shareText, url })
      } else {
        await navigator.clipboard.writeText(url)
        setNote('Link copied')
      }
    } catch {
      // user closed the share sheet
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    setBusy(true)
    try {
      const blob = await renderImage()
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'holostage-pass.png'
      a.click()
      URL.revokeObjectURL(a.href)
      setNote('Poster saved')
    } catch {
      setNote('Couldn’t save the image')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(url)
    setNote('Link copied')
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#05030f] px-5 pb-12 pt-6 font-inter text-white">
      <div aria-hidden className="absolute -left-32 top-20 size-96 rounded-full bg-[#5ef2ff]/10 blur-[100px]" />
      <div aria-hidden className="absolute -right-32 bottom-0 size-96 rounded-full bg-[#ff4fd8]/10 blur-[100px]" />

      <div className="relative mx-auto flex max-w-sm flex-col items-center">
        <a href="/" className="self-start font-display text-sm font-black text-white/70 hover:text-white">
          ← HOLOSTAGE
        </a>

        {poster === undefined && <div className="mt-16 h-[560px] w-full animate-pulse rounded-[28px] bg-white/5" />}

        {poster === null && (
          <div className="mt-24 text-center">
            <p className="font-display text-2xl font-bold">Pass not found</p>
            <p className="mt-2 text-white/60">This holo-pass doesn’t exist (yet).</p>
            <a href="/pass" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-[#05030f]">
              Get your own
            </a>
          </div>
        )}

        {poster && (
          <>
            <p className="mt-6 text-center text-sm text-white/60">{isMine ? 'Your pass is ready. Show it off ✨' : `${poster.name} is going. Are you?`}</p>
            <motion.div
              initial={{ opacity: 0, y: still ? 0 : 30, rotateX: still ? 0 : 12, scale: still ? 1 : 0.96 }}
              animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              transition={{ type: 'spring', duration: 0.6, bounce: 0.25 }}
              className="mt-4 w-full [perspective:800px]"
            >
              <Poster ref={ref} poster={poster} animate={!still} />
            </motion.div>

            <div className="mt-6 grid w-full gap-3">
              {isMine ? (
                <>
                  <a
                    href="/concert"
                    className="grid h-14 place-items-center rounded-full bg-[#d7ff54] text-base font-bold text-[#161616] shadow-[0_0_30px_rgba(215,255,84,0.35)] transition-transform active:scale-[0.98]"
                  >
                    Join the concert room →
                  </a>
                  <button
                    type="button"
                    onClick={share}
                    disabled={busy}
                    className="h-14 cursor-pointer rounded-full bg-[linear-gradient(100deg,#5ef2ff,#a78bfa,#ff4fd8)] text-base font-bold text-[#05030f] shadow-[0_0_30px_rgba(167,139,250,0.45)] transition-transform active:scale-[0.98] disabled:opacity-60"
                  >
                    {busy ? 'Preparing…' : 'Share my poster'}
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={download} disabled={busy} className="h-12 cursor-pointer rounded-full border border-white/15 bg-white/5 text-sm font-semibold hover:border-white/40 disabled:opacity-60">
                      Save image
                    </button>
                    <button type="button" onClick={copy} className="h-12 cursor-pointer rounded-full border border-white/15 bg-white/5 text-sm font-semibold hover:border-white/40">
                      Copy link
                    </button>
                  </div>
                </>
              ) : (
                <a href="/pass" className="grid h-14 place-items-center rounded-full bg-[linear-gradient(100deg,#5ef2ff,#a78bfa,#ff4fd8)] text-base font-bold text-[#05030f]">
                  Get your own holo-pass
                </a>
              )}
            </div>
          </>
        )}
      </div>

      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center">
        {note && <div className="rounded-full border border-[#5ef2ff]/40 bg-[#0a0718]/90 px-5 py-2.5 text-sm font-semibold backdrop-blur">{note}</div>}
      </div>
    </main>
  )
}
