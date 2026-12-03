import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { CONCERT_WS_URL, roomUrl } from '../lib/urls'
import { paletteFor, seedNumber } from '../lib/hologram'
import { reactions } from '../data/concert'
import { getConcert, type Concert } from '../lib/concerts'
import { useSession } from '../lib/auth'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import { loadSpotifyApi, useVenueSpotify } from './spotify'

const Hologram3D = lazy(() => import('./Hologram3D'))

type Fan = { id: string; name: string; seed: string; device: string; host?: boolean }
type Burst = { key: number; from: string; emoji: string }
type Track = { uri: string; title: string; artist: string }
type Playlist = { kind: string; id: string; name: string; cover: string | null; tracks: Track[] }
type Ad = { id: string; text: string; sub: string; url: string | null; image: string | null }
type RoomState = { playlist: Playlist | null; index: number; ads?: Ad[]; spotlight?: { id: string; until: number } | null; ticker?: boolean }

/** Live pixel height of an element (for laying out fixed bars so nothing overlaps). */
function useHeight() {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [h, setH] = useState(0)
  useEffect(() => {
    if (!el) return setH(0)
    const ro = new ResizeObserver(() => setH(el.getBoundingClientRect().height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [setEl, h] as const
}

const isMobile = () => /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
function mySeed() {
  let s = localStorage.getItem('holostage:seed')
  if (!s) {
    s = crypto.randomUUID()
    localStorage.setItem('holostage:seed', s)
  }
  return s
}

/**
 * Live connection to one concert room. The DJ's Supabase token is sent on connect; the server decides
 * whether this connection is the host (only that concert's creator), so other DJs or fans can't take over.
 */
function useRoom(code: string, name: string | null, token: string | null) {
  const [fans, setFans] = useState<Fan[]>([])
  const [you, setYou] = useState<string | null>(null)
  const [isHost, setIsHost] = useState(false)
  const [state, setState] = useState<RoomState>({ playlist: null, index: 0 })
  const [status, setStatus] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const [bursts, setBursts] = useState<Burst[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [loadingPlaylist, setLoadingPlaylist] = useState(false)
  const ws = useRef<WebSocket | null>(null)
  const n = useRef(0)

  useEffect(() => {
    if (!name) return
    let closed = false
    let retry: ReturnType<typeof setTimeout>
    const connect = () => {
      setStatus('connecting')
      const q = new URLSearchParams({ room: code, name, seed: mySeed(), device: isMobile() ? 'mobile' : 'desktop' })
      if (token) q.set('token', token)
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
          setIsHost(!!msg.isHost)
          if (msg.state) setState(msg.state)
        } else if (msg.type === 'state') {
          setState(msg.state)
          setLoadingPlaylist(false)
        } else if (msg.type === 'react') {
          const key = n.current++
          setBursts((b) => [...b.slice(-30), { key, from: msg.from, emoji: msg.emoji }])
          setTimeout(() => setBursts((b) => b.filter((x) => x.key !== key)), 1800)
        } else if (msg.type === 'denied' || msg.type === 'error') {
          setNotice(msg.reason)
          setLoadingPlaylist(false)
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
  }, [code, name, token])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 3500)
    return () => clearTimeout(t)
  }, [notice])

  const send = (m: object) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify(m))
  return {
    fans,
    you,
    isHost,
    state,
    status,
    bursts,
    notice,
    loadingPlaylist,
    react: (emoji: string) => send({ type: 'react', emoji }),
    setSong: (index: number) => send({ type: 'song', index }),
    ad: (m: object) => send({ type: 'ad', ...m }),
    loadPlaylist: (url: string) => {
      setLoadingPlaylist(true)
      send({ type: 'playlist', url })
    },
  }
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
          <path d={h % 2 ? 'M9 28 L2 10 L6 9 L13 26 Z M31 28 L38 10 L34 9 L27 26 Z' : 'M9 28 L1 40 L4 42 L12 31 Z M31 28 L38 10 L34 9 L27 26 Z'} />
        </g>
      </motion.svg>
      <span className={`mt-1 max-w-[6rem] truncate rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isYou ? 'bg-[#d7ff54] text-[#161616]' : fan.host ? 'bg-[#ff7168] text-[#161616]' : 'bg-white/10 text-white/80'}`}>
        {fan.host ? '🎧 ' : ''}
        {isYou ? 'You' : fan.name}
        {!fan.host && <span className="ml-1 opacity-60">{fan.device === 'mobile' ? '📱' : '💻'}</span>}
      </span>
    </div>
  )
}

/** DJ promos: create ads/announcements, spotlight one on every screen, or loop them in a ticker. */
function PromoTab({ state, onAd }: { state: RoomState; onAd: (m: object) => void }) {
  const [text, setText] = useState('')
  const [sub, setSub] = useState('')
  const [link, setLink] = useState('')
  const [image, setImage] = useState('')
  const ads = state.ads ?? []
  const field = 'h-10 w-full rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-semibold outline-none'
  function add(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    onAd({ action: 'add', ad: { text, sub, url: link.trim() || undefined, image: image.trim() || undefined } })
    setText('')
    setSub('')
    setLink('')
    setImage('')
  }
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <form onSubmit={add} className="grid gap-2 border-b-2 border-[#161616] p-4">
        <input className={field} required maxLength={60} placeholder="Headline, e.g. 2-for-1 drinks till 10" value={text} onChange={(e) => setText(e.target.value)} />
        <input className={field} maxLength={120} placeholder="Details (optional)" value={sub} onChange={(e) => setSub(e.target.value)} />
        <input className={field} type="url" placeholder="Link, https://… (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
        <input className={field} type="url" placeholder="Image URL, https://… (optional)" value={image} onChange={(e) => setImage(e.target.value)} />
        <button type="submit" disabled={!text.trim()} className="h-10 cursor-pointer rounded-full bg-[#161616] text-[0.65rem] font-bold uppercase text-white disabled:opacity-40">
          Add promo
        </button>
      </form>
      <label className="flex cursor-pointer items-center justify-between gap-3 border-b-2 border-[#161616] px-4 py-3 text-sm font-bold">
        Run promos as a ticker on every screen
        <input type="checkbox" checked={!!state.ticker} onChange={(e) => onAd({ action: 'ticker', on: e.target.checked })} className="size-5 accent-[#161616]" />
      </label>
      <ul className="flex-1 overflow-y-auto p-2">
        {ads.map((a) => (
          <li key={a.id} className="flex items-center gap-2 rounded-2xl px-2 py-2 hover:bg-black/5">
            {a.image && <img src={a.image} alt="" className="size-10 shrink-0 rounded-lg border-2 border-[#161616] object-cover" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{a.text}</span>
              {a.sub && <span className="block truncate text-xs opacity-60">{a.sub}</span>}
            </span>
            <button type="button" onClick={() => onAd({ action: 'show', id: a.id })} className="shrink-0 cursor-pointer rounded-full bg-[#d7ff54] px-3 py-1.5 text-[0.6rem] font-bold uppercase ring-2 ring-[#161616]">
              Spotlight
            </button>
            <button type="button" aria-label={`Remove ${a.text}`} onClick={() => onAd({ action: 'remove', id: a.id })} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-[#ff7168]/40">
              ✕
            </button>
          </li>
        ))}
        {ads.length === 0 && <li className="p-3 text-sm text-black/60">Add a promo, merch drop or sponsor. Spotlight shows it big on every screen for 15 seconds.</li>}
      </ul>
    </div>
  )
}

/** Big promo card shown on every screen while the DJ spotlights it. */
function useSpotlight(state: RoomState) {
  const [ad, setAd] = useState<Ad | null>(null)
  const sp = state.spotlight
  useEffect(() => {
    const found = sp ? state.ads?.find((a) => a.id === sp.id) : null
    const left = sp ? Math.min(sp.until - Date.now(), 15000) : 0
    if (!found || left <= 0) return setAd(null)
    setAd(found)
    const t = setTimeout(() => setAd(null), left)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp?.id, sp?.until, state.ads])
  return [ad, () => setAd(null)] as const
}

/** The DJ's controls: load a Spotify link, pick tracks. Only rendered for the verified host. */
function DjPanel({ state, loading, onLoad, onPick, onAd, onClose, top, bottom }: { state: RoomState; loading: boolean; onLoad: (url: string) => void; onPick: (i: number) => void; onAd: (m: object) => void; onClose: () => void; top: number; bottom: number }) {
  const [tab, setTab] = useState<'music' | 'promos'>('music')
  const [url, setUrl] = useState('')
  const pl = state.playlist
  function submit(e: FormEvent) {
    e.preventDefault()
    if (url.trim()) onLoad(url.trim())
  }
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      style={{ top: top + 8, bottom: bottom + 8 }}
      className="fixed inset-x-3 z-40 flex flex-col overflow-hidden rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb] text-[#161616] shadow-[8px_8px_0_#d7ff54] sm:inset-x-auto sm:right-4 sm:w-[380px]"
    >
      <div className="flex items-center justify-between border-b-2 border-[#161616] px-4 py-3">
        <p className="font-cond text-2xl font-black uppercase italic leading-none">🎧 DJ booth</p>
        <button type="button" onClick={onClose} aria-label="Close DJ booth" className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-black/10">
          ✕
        </button>
      </div>
      <div className="flex gap-1 border-b-2 border-[#161616] p-2 text-[0.65rem] font-bold uppercase">
        {(['music', 'promos'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`flex-1 cursor-pointer rounded-full py-2 transition-colors ${tab === t ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}>
            {t === 'music' ? '♫ Music' : '📣 Promos'}
          </button>
        ))}
      </div>
      {tab === 'promos' ? (
        <PromoTab state={state} onAd={onAd} />
      ) : (
      <>
      <form onSubmit={submit} className="grid gap-2 border-b-2 border-[#161616] p-4">
        <label className="text-[0.6rem] font-bold uppercase tracking-[0.14em]" htmlFor="pl-url">
          Spotify playlist, album or artist link
        </label>
        <div className="flex gap-2">
          <input
            id="pl-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://open.spotify.com/playlist/…"
            className="h-11 min-w-0 flex-1 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-semibold outline-none"
          />
          <button type="submit" disabled={loading || !url.trim()} className="h-11 shrink-0 cursor-pointer rounded-full bg-[#161616] px-4 text-[0.65rem] font-bold uppercase text-white disabled:opacity-40">
            {loading ? 'Loading…' : 'Load'}
          </button>
        </div>
        <p className="text-[0.65rem] text-black/55">In Spotify: Share → Copy link. Public playlists only.</p>
      </form>
      {pl ? (
        <>
          <div className="flex items-center gap-3 px-4 pt-4">
            {pl.cover && <img src={pl.cover} alt="" className="size-12 rounded-lg border-2 border-[#161616] object-cover" />}
            <div className="min-w-0">
              <p className="truncate font-bold">{pl.name}</p>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.1em] text-black/55">{pl.tracks.length} tracks · tap to play for everyone</p>
            </div>
          </div>
          <ol className="mt-3 flex-1 overflow-y-auto px-2 pb-3">
            {pl.tracks.map((t, i) => (
              <li key={`${t.uri}-${i}`}>
                <button
                  type="button"
                  onClick={() => onPick(i)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors ${i === state.index ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}
                >
                  <span className="w-5 shrink-0 text-right text-xs font-bold tabular-nums opacity-60">{i === state.index ? '▶' : i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{t.title}</span>
                    <span className="block truncate text-xs opacity-60">{t.artist}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="p-4 text-sm text-black/60">No music yet. Paste a Spotify link above and the whole room will hear it.</p>
      )}
      </>
      )}
    </motion.aside>
  )
}

/** /c/:code: one concert's live room. Fans join with a name; the concert's creator (signed in) is the DJ. */
export default function RoomPage({ code }: { code: string }) {
  const still = useReducedMotion() ?? false
  const session = useSession()
  const [concert, setConcert] = useState<Concert | null | undefined>(undefined)
  const [name, setName] = useState<string | null>(null)
  const [draft, setDraft] = useState(() => localStorage.getItem('holostage:name') ?? '')
  const [music, setMusicState] = useState(() => localStorage.getItem('holostage:player') !== 'hidden')
  const setMusic = (f: (m: boolean) => boolean) =>
    setMusicState((m) => {
      const v = f(m)
      localStorage.setItem('holostage:player', v ? 'shown' : 'hidden')
      return v
    })
  const [headerRef, headerH] = useHeight()
  const [tickerRef, tickerH] = useHeight()
  const [dockRef, dockH] = useHeight()
  const [booth, setBooth] = useState(true)
  const [bigQr, setBigQr] = useState(false)
  const [playerEl, setPlayerEl] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    getConcert(code).then(setConcert)
  }, [code])
  useEffect(() => void loadSpotifyApi(), [])

  // Only the signed-in owner sends a token; the server still verifies it.
  const ownsIt = !!session && !!concert && session.user.id === concert.host_id
  const token = ownsIt ? session.access_token : null
  const room = useRoom(code.toUpperCase(), session === undefined ? null : name, token)
  const track = room.state.playlist?.tracks[room.state.index] ?? null
  useVenueSpotify(playerEl, track?.uri ?? null, !!name)
  const mobile = room.fans.filter((f) => f.device === 'mobile' && !f.host).length
  const [spot, closeSpot] = useSpotlight(room.state)
  const tickerAds = room.state.ticker ? room.state.ads ?? [] : []
  const url = roomUrl(code.toUpperCase())

  function join(e: FormEvent) {
    e.preventDefault()
    const n = draft.trim().slice(0, 24)
    if (!n) return
    localStorage.setItem('holostage:name', n)
    setName(n)
  }

  if (concert === undefined) return <main className="grid min-h-dvh place-items-center bg-[#161616] font-dm text-white/60">Loading concert…</main>

  if (concert === null) {
    return (
      <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-5 font-dm text-[#161616]">
        <LiquidField />
        <div className="relative z-10 max-w-sm text-center">
          <h1 className="rv-head text-6xl italic leading-[0.8]">No such concert</h1>
          <p className="mt-4">Code “{code.toUpperCase()}” doesn’t exist (or the DJ deleted it).</p>
          <a href="/concert" className="mt-6 inline-block rounded-full border-2 border-[#161616] bg-[#d7ff54] px-6 py-3 text-[0.7rem] font-bold uppercase">
            Enter another code
          </a>
        </div>
      </main>
    )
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
            Live concert · {concert.code}
          </p>
          <h1 className="rv-head mt-4 break-words text-[clamp(3.2rem,15vw,6rem)] italic leading-[0.8]">
            {concert.title}
          </h1>
          <p className="mt-5 max-w-xs text-sm leading-relaxed">
            {ownsIt ? 'You’re the DJ for this concert. Enter to open the DJ booth.' : 'Pick a name. You’ll appear as a hologram fan in the crowd on every screen.'}
          </p>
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
            className="mt-3 flex h-14 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616]"
          >
            {ownsIt ? 'Enter as DJ' : 'Enter the concert'}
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
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] overflow-hidden opacity-50 [mask-image:linear-gradient(to_top,black_30%,transparent)]">
        <div className="relative isolate h-full">
          <LiquidField />
        </div>
      </div>
      <div aria-hidden className="rv-grain" />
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
      <header ref={headerRef} className="relative z-10 flex items-center justify-between gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <a href={ownsIt ? '/dj' : '/'} className="flex min-w-0 items-center gap-2 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo invert />
          <span className="truncate">{concert.title}</span>
        </a>
        <div className="flex shrink-0 items-center gap-2">
          {room.isHost && (
            <button type="button" onClick={() => setBooth((b) => !b)} className="cursor-pointer rounded-full border-2 border-[#d7ff54] px-3.5 py-1 text-[0.65rem] font-bold uppercase text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
              🎧 DJ booth
            </button>
          )}
          <div className="flex items-center gap-2 rounded-full bg-[#d7ff54] px-3.5 py-1.5 text-[0.65rem] font-bold uppercase text-[#161616]">
            <span className={`size-2 rounded-full ${room.status === 'live' ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-[#161616]/40'}`} />
            <span className="font-cond text-base font-black italic leading-none tabular-nums">{room.fans.length}</span> live
            <span className="hidden text-black/55 min-[420px]:inline">· 📱 {mobile}</span>
          </div>
        </div>
      </header>

      {/* Stage */}
      <section style={{ paddingTop: tickerH }} className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
        <div className="relative w-[min(17rem,38dvh)] sm:w-80">
          <Suspense fallback={<div className="aspect-[4/5] w-full" />}>
            <Hologram3D still={still} className="aspect-[4/5] w-full [filter:drop-shadow(0_0_12px_rgba(154,236,230,0.6))]" />
          </Suspense>
        </div>
        <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[#ff7168]">
          {track ? `Now playing · ${room.state.index + 1}/${room.state.playlist!.tracks.length}` : room.isHost ? 'Open the DJ booth to pick music' : 'Waiting for the DJ'}
        </p>
        <div className="flex max-w-full items-center gap-3 px-4">
          {room.isHost && track && (
            <button type="button" aria-label="Previous track" onClick={() => room.setSong(Math.max(0, room.state.index - 1))} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
              <Arrow className="w-4 rotate-180" />
            </button>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={track?.uri ?? 'none'}
              initial={{ opacity: 0, y: still ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: still ? 0 : -10 }}
              transition={{ duration: 0.2 }}
              className="min-w-0 text-center"
            >
              <p className="rv-head truncate text-[clamp(2rem,8vw,3.2rem)] italic leading-[0.9]">{track ? track.title : 'Doors open'}</p>
              {track && <p className="truncate text-xs font-bold uppercase tracking-[0.12em] text-white/60">{track.artist}</p>}
            </motion.div>
          </AnimatePresence>
          {room.isHost && track && (
            <button type="button" aria-label="Next track" onClick={() => room.setSong((room.state.index + 1) % room.state.playlist!.tracks.length)} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
              <Arrow className="w-4" />
            </button>
          )}
        </div>
        {!room.isHost && <p className="mt-2 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-white/40">🔒 The DJ controls the music</p>}
      </section>

      {/* Crowd */}
      <section style={{ paddingBottom: dockH + 24 }} className="relative z-10 mx-auto mt-6 max-w-4xl px-2 [perspective:700px] sm:px-4">
        <div className="rounded-t-[50%] border-t-2 border-[#d7ff54]/40 px-4 pt-8 [transform:rotateX(18deg)]">
          <motion.ul layout className="flex flex-wrap justify-center gap-x-4 gap-y-6">
            <AnimatePresence>
              {room.fans.map((f) => (
                <motion.li
                  key={f.id}
                  layout={!still}
                  initial={{ opacity: 0, scale: 0.3, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.3 }}
                  transition={{ type: 'spring', duration: 0.5, bounce: 0.35 }}
                >
                  <FanAvatar fan={f} isYou={f.id === room.you} bursts={room.bursts.filter((b) => b.from === f.id)} still={still} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {room.fans.length <= 1 && room.status === 'live' && (
            <p className="pb-6 pt-3 text-center text-[0.7rem] font-bold uppercase tracking-[0.1em] text-white/50">It’s just you so far. Scan the code to fill the room.</p>
          )}
        </div>
      </section>

      <AnimatePresence>{room.isHost && booth && <DjPanel state={room.state} loading={room.loadingPlaylist} onLoad={room.loadPlaylist} onPick={room.setSong} onAd={room.ad} onClose={() => setBooth(false)} top={headerH + tickerH} bottom={dockH} />}</AnimatePresence>

      {/* DJ promo ticker */}
      {tickerAds.length > 0 && (
        <div ref={tickerRef} style={{ top: headerH }} className="fixed inset-x-0 z-20 overflow-hidden border-y-2 border-[#161616] bg-[#d7ff54] py-1.5 text-[#161616]">
          <div className="flex w-max gap-10 whitespace-nowrap font-cond text-lg font-black uppercase italic [animation:rv-marquee_24s_linear_infinite] motion-reduce:[animation:none]">
            {[...tickerAds, ...tickerAds, ...tickerAds, ...tickerAds].map((a, i) => (
              <a key={i} href={a.url ?? undefined} target="_blank" rel="noopener noreferrer" className={a.url ? 'underline-offset-4 hover:underline' : 'pointer-events-none'}>
                📣 {a.text}
                {a.sub && <span className="ml-2 font-dm text-xs font-bold normal-case not-italic opacity-70">{a.sub}</span>}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* DJ promo spotlight */}
      <AnimatePresence>
        {spot && (
          <motion.div
            key={spot.id}
            initial={{ opacity: 0, scale: still ? 1 : 0.9, y: still ? 0 : 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: still ? 1 : 0.95 }}
            transition={{ type: 'spring', duration: 0.45, bounce: 0.3 }}
            className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-lg -translate-y-1/2 overflow-hidden rounded-[30px] border-2 border-[#161616] bg-[#d7ff54] text-[#161616] shadow-[12px_12px_0_#161616]"
          >
            {spot.image && <img src={spot.image} alt="" className="max-h-56 w-full border-b-2 border-[#161616] object-cover" />}
            <div className="p-6">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em]">📣 From the DJ</p>
              <p className="rv-head mt-2 break-words text-[clamp(2.4rem,9vw,4rem)] italic leading-[0.85]">{spot.text}</p>
              {spot.sub && <p className="mt-3 text-sm font-semibold">{spot.sub}</p>}
              <div className="mt-5 flex gap-2">
                {spot.url && (
                  <a href={spot.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#161616] px-5 py-3 text-[0.7rem] font-bold uppercase text-white">
                    Check it out ↗
                  </a>
                )}
                <button type="button" onClick={closeSpot} className="cursor-pointer rounded-full border-2 border-[#161616] px-5 py-2.5 text-[0.7rem] font-bold uppercase">
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notices (denied / errors) */}
      <div aria-live="polite" role="status" style={{ top: headerH + tickerH + 8 }} className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4">
        <AnimatePresence>
          {room.notice && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-full border-2 border-[#161616] bg-[#ff7168] px-5 py-2.5 text-sm font-bold text-[#161616]">
              {room.notice}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom dock: Spotify player stacked above the reactions, QR on the right. One flow layout, so nothing overlaps. */}
      <div ref={dockRef} className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-center gap-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:justify-between sm:p-4 [&>*]:pointer-events-auto">
        <div className="flex w-full flex-col items-center gap-3 sm:w-[380px] sm:items-start">
        {/* Spotify player follows the DJ. Hidden (not unmounted) when toggled off so the music keeps playing. */}
        <div
          aria-hidden={!(music && track)}
          className={
            music && track
              ? 'w-full overflow-hidden rounded-2xl border-2 border-[#161616] bg-[#161616] shadow-[6px_6px_0_#d7ff54]'
              : 'pointer-events-none absolute -left-[9999px] h-20 w-[380px] opacity-0'
          }
        >
          <div ref={setPlayerEl} className="h-20 [&_iframe]:block" />
        </div>
        <div className="flex gap-1 rounded-full border-2 border-[#d7ff54] bg-[#161616]/85 p-1 backdrop-blur-md">
          <motion.button
            type="button"
            aria-label={music ? 'Hide music player' : 'Show music player'}
            aria-pressed={music}
            whileTap={{ scale: 0.85 }}
            onClick={() => setMusic((m) => !m)}
            className={`grid size-10 cursor-pointer place-items-center rounded-full text-xl transition-colors sm:size-11 ${music ? 'bg-[#1ed760] text-black' : 'text-[#1ed760] hover:bg-white/10'}`}
            title={music ? 'Hide music player' : 'Show music player'}
          >
            ♫
          </motion.button>
          {reactions.map((r) => (
            <motion.button key={r} type="button" aria-label={`Send ${r}`} whileTap={{ scale: 0.8 }} onClick={() => room.react(r)} className="grid size-10 cursor-pointer place-items-center rounded-full text-xl hover:bg-white/10 sm:size-11">
              {r}
            </motion.button>
          ))}
        </div>
        </div>
        <button
          type="button"
          onClick={() => setBigQr(true)}
          className="hidden -rotate-2 cursor-pointer items-center gap-3 rounded-[22px] border-2 border-[#161616] bg-[#d7ff54] p-2 pr-4 text-left text-[#161616] shadow-[6px_6px_0_rgba(0,0,0,0.5)] transition-transform hover:rotate-0 sm:flex"
        >
          <div className="rounded-xl bg-white p-1.5">
            <QRCodeSVG value={url} size={76} fgColor="#161616" />
          </div>
          <div>
            <p className="w-28 font-cond text-xl font-black uppercase italic leading-[0.9]">Scan to join the crowd</p>
            <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.12em]">Code {concert.code}</p>
          </div>
        </button>
      </div>

      {/* Big QR for the projector */}
      <AnimatePresence>
        {bigQr && (
          <motion.button
            type="button"
            aria-label="Close QR"
            onClick={() => setBigQr(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid cursor-pointer place-items-center bg-black/80 p-6 backdrop-blur"
          >
            <motion.div initial={{ scale: still ? 1 : 0.9 }} animate={{ scale: 1 }} className="rounded-[36px] border-2 border-[#161616] bg-[#d7ff54] p-6 text-center text-[#161616] shadow-[12px_12px_0_#161616]">
              <div className="rounded-3xl bg-white p-4">
                <QRCodeSVG value={url} size={420} fgColor="#161616" className="h-auto w-[min(70vw,60vh)]" />
              </div>
              <p className="rv-head mt-4 text-5xl italic leading-none">Scan to join</p>
              <p className="mt-1 text-sm font-bold uppercase tracking-[0.14em]">{concert.title} · code {concert.code}</p>
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>
    </main>
  )
}
