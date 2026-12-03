import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { CONCERT_WS_URL, SPOTIFY_EMBED, concertUrl } from '../lib/urls'
import { paletteFor, seedNumber } from '../lib/hologram'
import { LIVE_SHOW_ID, reactions, shows } from '../data/concert'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'

const Hologram3D = lazy(() => import('./Hologram3D'))
const SETLIST = (shows.find((s) => s.id === LIVE_SHOW_ID) ?? shows[0]).setlist

type Fan = { id: string; name: string; seed: string; device: string; ts: number }
type Burst = { key: number; from: string; emoji: string }

export const isMobile = () => /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
function mySeed() {
  let s = localStorage.getItem('holostage:seed')
  if (!s) {
    s = crypto.randomUUID()
    localStorage.setItem('holostage:seed', s)
  }
  return s
}

/** Live connection to the AWS WebSocket venue. Auto-reconnects. */
function useVenue(name: string | null) {
  const [fans, setFans] = useState<Fan[]>([])
  const [you, setYou] = useState<string | null>(null)
  const [status, setStatus] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const [bursts, setBursts] = useState<Burst[]>([])
  const [song, setSongState] = useState(0)
  const ws = useRef<WebSocket | null>(null)
  const n = useRef(0)

  useEffect(() => {
    if (!name) return
    let closed = false
    let retry: ReturnType<typeof setTimeout>
    const connect = () => {
      setStatus('connecting')
      const q = new URLSearchParams({ name, seed: mySeed(), device: isMobile() ? 'mobile' : 'desktop' })
      const sock = new WebSocket(`${CONCERT_WS_URL}?${q}`)
      ws.current = sock
      sock.onopen = () => {
        setStatus('live')
        sock.send(JSON.stringify({ type: 'hello' }))
      }
      sock.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.type === 'roster') {
          setFans(msg.roster)
          setYou(msg.you)
          if (typeof msg.song === 'number') setSongState(msg.song)
        } else if (msg.type === 'song') {
          setSongState(msg.index)
        } else if (msg.type === 'react') {
          const key = n.current++
          setBursts((b) => [...b.slice(-30), { key, from: msg.from, emoji: msg.emoji }])
          setTimeout(() => setBursts((b) => b.filter((x) => x.key !== key)), 1800)
        }
      }
      sock.onclose = () => {
        if (closed) return
        setStatus('offline')
        retry = setTimeout(connect, 2000)
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(retry)
      ws.current?.close()
    }
  }, [name])

  const react = (emoji: string) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify({ type: 'react', emoji }))
  // Host only: the server rejects this from phones (device !== 'desktop').
  const setSong = (index: number) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify({ type: 'song', index }))
  return { fans, you, status, bursts, react, song, setSong }
}

/** A crowd member: a little hologram avatar tinted by their seed's palette. */
function FanAvatar({ fan, isYou, bursts, still }: { fan: Fan; isYou: boolean; bursts: Burst[]; still: boolean }) {
  const pal = paletteFor(fan.seed)
  const h = seedNumber(fan.seed)
  const delay = (h % 100) / 100
  return (
    <div className="relative flex flex-col items-center">
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.span
            key={b.key}
            className="pointer-events-none absolute -top-6 text-2xl"
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], y: -60, scale: 1.2 }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
          >
            {b.emoji}
          </motion.span>
        ))}
      </AnimatePresence>
      <motion.svg
        viewBox="0 0 40 64"
        className="w-9 sm:w-11"
        style={{ filter: `drop-shadow(0 0 6px ${pal.css})` }}
        animate={still ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 0.5 + (h % 3) * 0.1, repeat: Infinity, ease: 'easeInOut', delay }}
      >
        <defs>
          <linearGradient id={`g-${fan.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`rgb(${pal.top.map((c) => c * 255).join(',')})`} />
            <stop offset="1" stopColor={`rgb(${pal.bottom.map((c) => c * 255).join(',')})`} />
          </linearGradient>
        </defs>
        <g fill={`url(#g-${fan.id})`} opacity="0.9">
          <circle cx="20" cy="12" r="9" />
          <path d="M9 26 Q20 20 31 26 L34 62 L6 62 Z" />
          {/* arms up (cheering) */}
          <path d={h % 2 ? 'M9 28 L2 10 L6 9 L13 26 Z M31 28 L38 10 L34 9 L27 26 Z' : 'M9 28 L1 40 L4 42 L12 31 Z M31 28 L38 10 L34 9 L27 26 Z'} />
        </g>
      </motion.svg>
      <span className={`mt-1 max-w-[5.5rem] truncate rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isYou ? 'bg-[#d7ff54] text-[#161616]' : 'bg-white/10 text-white/80'}`}>
        {isYou ? 'You' : fan.name}
        <span className="ml-1 opacity-60">{fan.device === 'mobile' ? '📱' : '💻'}</span>
      </span>
    </div>
  )
}

/** /concert: a shared virtual venue. Every device that joins adds a character to the crowd (AWS WebSocket). */
export default function ConcertPage() {
  const still = useReducedMotion() ?? false
  const [name, setName] = useState<string | null>(null)
  const [draft, setDraft] = useState(() => localStorage.getItem('holostage:name') ?? '')
  const { fans, you, status, bursts, react, song, setSong } = useVenue(name)
  const isHost = !isMobile() // the desktop venue screen runs the show
  const mobile = fans.filter((f) => f.device === 'mobile').length
  const [music, setMusic] = useState(false)

  function join(e: FormEvent) {
    e.preventDefault()
    const n = draft.trim().slice(0, 24)
    if (!n) return
    localStorage.setItem('holostage:name', n)
    setName(n)
  }

  if (!name) {
    return (
      <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-5 font-dm text-[#161616]">
        <LiquidField />
        <div aria-hidden className="rv-grain" />
        <a href="/" className="absolute left-5 top-[max(1.25rem,env(safe-area-inset-top))] z-10 flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo />
          HOLOSTAGE
        </a>
        <form onSubmit={join} className="relative z-10 w-full max-w-md">
          <p className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.14em]">
            <span className="size-2 animate-pulse rounded-full bg-[#ff3b30] motion-reduce:animate-none" />
            Live concert room · NOVA-9
          </p>
          <h1 className="rv-head mt-4 text-[clamp(3.6rem,17vw,6.5rem)] italic leading-[0.78]">
            Enter
            <span className="rv-outline block">the room.</span>
          </h1>
          <p className="mt-5 max-w-xs text-sm leading-relaxed">Pick a name. You’ll appear as a hologram fan in the crowd on every screen.</p>
          <input
            autoFocus
            required
            maxLength={24}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Your name"
            className="mt-8 h-14 w-full rounded-full border-2 border-[#161616] bg-white/60 px-6 text-lg font-bold outline-none backdrop-blur placeholder:font-medium placeholder:text-black/40 focus:bg-white"
          />
          <button
            type="submit"
            className="mt-3 flex h-14 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616] active:translate-x-0 active:translate-y-0 active:shadow-none"
          >
            Enter the venue
            <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
              <Arrow className="w-5" />
            </i>
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#161616] font-dm text-white">
      {/* Liquid glow on the floor, like the landing hero */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] overflow-hidden opacity-50 [mask-image:linear-gradient(to_top,black_30%,transparent)]">
        <div className="relative h-full isolate">
          <LiquidField />
        </div>
      </div>
      <div aria-hidden className="rv-grain" />

      {/* Stage lights in the liquid palette */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {[-30, -10, 10, 30].map((r, i) => (
          <motion.div
            key={r}
            className="absolute left-[calc(50%-5rem)] top-0 h-[70vh] w-40 origin-top blur-md [clip-path:polygon(45%_0,55%_0,100%_100%,0_100%)]"
            style={{ rotate: r, background: `linear-gradient(to bottom, ${['rgba(154,236,230,0.4)', 'rgba(255,113,104,0.4)', 'rgba(198,173,255,0.4)', 'rgba(215,255,84,0.3)'][i]}, transparent)` }}
            animate={still ? undefined : { rotate: [r - 8, r + 8, r - 8] }}
            transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>

      {/* HUD */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <a href="/" className="flex items-center gap-2 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo invert />
          <span className="hidden min-[380px]:inline">HOLOSTAGE</span>
        </a>
        <div className="flex items-center gap-2 rounded-full bg-[#d7ff54] px-3.5 py-1.5 text-[0.65rem] font-bold uppercase text-[#161616]">
          <span className={`size-2 rounded-full ${status === 'live' ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-[#161616]/40'}`} />
          <span className="font-cond text-base font-black italic leading-none tabular-nums">{fans.length}</span> live
          <span className="text-black/55">· 📱 {mobile} · 💻 {fans.length - mobile}</span>
        </div>
      </header>

      {/* Stage + hologram */}
      <section className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
        <div className="relative w-[min(17rem,38dvh)] sm:w-80">
          <Suspense fallback={<div className="aspect-[4/5] w-full" />}>
            <Hologram3D still={still} className="aspect-[4/5] w-full [filter:drop-shadow(0_0_12px_rgba(154,236,230,0.6))]" />
          </Suspense>
        </div>
                <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[#ff7168]">
          Now playing · {song + 1}/{SETLIST.length}
        </p>
        <div className="flex items-center gap-3 px-4">
          {isHost && (
            <button type="button" aria-label="Previous song" onClick={() => setSong((song + SETLIST.length - 1) % SETLIST.length)} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] transition-colors hover:bg-[#d7ff54] hover:text-[#161616]">
              <Arrow className="w-4 rotate-180" />
            </button>
          )}
          <AnimatePresence mode="wait">
            <motion.p
              key={song}
              initial={{ opacity: 0, y: still ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: still ? 0 : -10 }}
              transition={{ duration: 0.2 }}
              className="rv-head text-center text-[clamp(2rem,8vw,3.2rem)] italic leading-[0.85]"
            >
              NOVA-9 <span className="rv-outline [--rv-stroke:#f6f4ec]">“{SETLIST[song]}”</span>
            </motion.p>
          </AnimatePresence>
          {isHost && (
            <button type="button" aria-label="Next song" onClick={() => setSong((song + 1) % SETLIST.length)} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] transition-colors hover:bg-[#d7ff54] hover:text-[#161616]">
              <Arrow className="w-4" />
            </button>
          )}
        </div>
        {!isHost && <p className="mt-2 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-white/40">🔒 The venue screen controls the music</p>}
      </section>

      {/* Crowd floor */}
      <section className="relative z-10 mx-auto mt-6 max-w-4xl px-2 pb-[calc(7rem+env(safe-area-inset-bottom))] [perspective:700px] sm:px-4">
        <div className="rounded-t-[50%] border-t-2 border-[#d7ff54]/40 px-4 pt-8 [transform:rotateX(18deg)]">
          <motion.ul layout className="flex flex-wrap justify-center gap-x-4 gap-y-6">
            <AnimatePresence>
              {fans.map((f) => (
                <motion.li
                  key={f.id}
                  layout={!still}
                  initial={{ opacity: 0, scale: 0.3, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.3 }}
                  transition={{ type: 'spring', duration: 0.5, bounce: 0.35 }}
                >
                  <FanAvatar fan={f} isYou={f.id === you} bursts={bursts.filter((b) => b.from === f.id)} still={still} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {fans.length <= 1 && status === 'live' && (
            <p className="pb-6 pt-3 text-center text-[0.7rem] font-bold uppercase tracking-[0.1em] text-white/50">It’s just you so far. Scan the code on another device to fill the room.</p>
          )}
        </div>
      </section>

      {/* Soundtrack (Spotify embed), toggled by the ♫ button. */}
      <AnimatePresence>
        {isHost && music && (
          <motion.div
            initial={{ opacity: 0, y: still ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: still ? 0 : 16 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 overflow-hidden rounded-2xl border-2 border-[#161616] shadow-[6px_6px_0_#d7ff54] sm:left-4 sm:right-auto sm:w-[380px]"
          >
            <iframe
              title="Tonight’s soundtrack on Spotify"
              src={SPOTIFY_EMBED}
              width="100%"
              height="152"
              style={{ height: window.innerWidth < 640 ? 80 : 152 }}
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              className="block border-0"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom bar: reactions + QR */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-center gap-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:justify-between sm:p-4">
        <div className="flex gap-1 rounded-full border-2 border-[#d7ff54] bg-[#161616]/85 p-1 backdrop-blur-md">
          {isHost && (<motion.button
            type="button"
            aria-label={music ? 'Hide soundtrack' : 'Play the soundtrack'}
            aria-pressed={music}
            whileTap={{ scale: 0.85 }}
            onClick={() => setMusic((m) => !m)}
            className={`grid size-10 cursor-pointer place-items-center rounded-full text-xl transition-colors sm:size-11 ${music ? 'bg-[#1ed760] text-black' : 'text-[#1ed760] hover:bg-white/10'}`}
          >
            ♫
          </motion.button>)}
          {reactions.map((r) => (
            <motion.button
              key={r}
              type="button"
              aria-label={`Send ${r}`}
              whileTap={{ scale: 0.8 }}
              onClick={() => react(r)}
              className="grid size-10 cursor-pointer place-items-center rounded-full text-xl hover:bg-white/10 sm:size-11"
            >
              {r}
            </motion.button>
          ))}
        </div>
        <div className="hidden -rotate-2 items-center gap-3 rounded-[22px] border-2 border-[#161616] bg-[#d7ff54] p-2 pr-4 text-[#161616] shadow-[6px_6px_0_rgba(0,0,0,0.5)] sm:flex">
          <div className="rounded-xl bg-white p-1.5">
            <QRCodeSVG value={concertUrl()} size={76} fgColor="#161616" />
          </div>
          <p className="w-24 font-cond text-xl font-black uppercase italic leading-[0.9]">Scan to join the crowd</p>
        </div>
      </div>
    </main>
  )
}
