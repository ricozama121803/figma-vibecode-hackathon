import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { CONCERT_WS_URL, roomUrl } from '../lib/urls'
import {
  AVATAR_ACCESSORY_OPTIONS,
  AVATAR_EXPRESSION_OPTIONS,
  AVATAR_HAIR_OPTIONS,
  AVATAR_OUTFIT_OPTIONS,
  AVATAR_PALETTES,
  DANCE_MOVES,
  DEFAULT_PERFORMER,
  DEFAULT_STAGE,
  PERFORMER_PERSONAS,
  STAGE_PRESETS,
  isUnlocked,
  loadAvatarConfig,
  loadPerformerConfig,
  loadStageConfig,
  loadUnlocked,
  markJourneyStepDone,
  saveAvatarConfig,
  type AvatarConfig,
  type DanceMove,
  type PerformanceMode,
  type PerformerConfig,
  type StageConfig,
} from '../lib/holoState'
import { generateWithHoloAI } from '../lib/aiStudio'
import { reactions } from '../data/concert'
import { getConcert, type Concert } from '../lib/concerts'
import { useSession } from '../lib/auth'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import { loadSpotifyApi } from './spotify'
import { SOURCE_LABEL, sourceOf, VenuePlayer, type Track } from './player'
import HoloAvatar from './HoloAvatar'
import CommsDrawer, { type ChatMessage } from './CommsDrawer'
import InteractDrawer, { type DanceBattle, type LivePoll, type SongRequest } from './InteractDrawer'

const Hologram3D = lazy(() => import('./Hologram3D'))

type Fan = {
  id: string
  name: string
  seed: string
  device: string
  host?: boolean
  avatar?: Partial<AvatarConfig> | null
  dance?: DanceMove
  syncGroup?: string
}
type Burst = { key: number; from: string; emoji: string }
type Playlist = { kind: string; id: string; name: string; cover: string | null; tracks: Track[] }
type Ad = { id: string; text: string; sub: string; url: string | null; image: string | null }
type RoomState = {
  playlist: Playlist | null
  index: number
  ads?: Ad[]
  spotlight?: { id: string; until: number } | null
  ticker?: boolean
  stage?: StageConfig
  performer?: PerformerConfig
  requests?: SongRequest[]
  poll?: LivePoll | null
  battle?: DanceBattle | null
}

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
function useRoom(code: string, name: string | null, token: string | null, avatar: AvatarConfig) {
  const [fans, setFans] = useState<Fan[]>([])
  const [you, setYou] = useState<string | null>(null)
  const [isHost, setIsHost] = useState(false)
  const [state, setState] = useState<RoomState>({ playlist: null, index: 0 })
  const [status, setStatus] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const [bursts, setBursts] = useState<Burst[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [loadingPlaylist, setLoadingPlaylist] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [audienceColor, setAudienceColor] = useState<string | null>(null)
  const [cheerLevel, setCheerLevel] = useState(18)
  const [rtcSignal, setRtcSignal] = useState<{ from: string; fromName: string; signal: unknown } | null>(null)

  const ws = useRef<WebSocket | null>(null)
  const n = useRef(0)
  const lightTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const initialAvatar = useRef(avatar)

  useEffect(() => {
    initialAvatar.current = avatar
  }, [avatar])

  // Gentle cheer meter decay
  useEffect(() => {
    const t = setInterval(() => setCheerLevel((c) => Math.max(10, c - 3)), 900)
    return () => clearInterval(t)
  }, [])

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
        sock.send(
          JSON.stringify({
            type: 'hello',
            avatar: initialAvatar.current,
            dance: initialAvatar.current.dance,
          }),
        )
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
        } else if (msg.type === 'light') {
          setAudienceColor(msg.color)
          if (lightTimer.current) clearTimeout(lightTimer.current)
          lightTimer.current = setTimeout(() => setAudienceColor(null), 2200)
        } else if (msg.type === 'cheer') {
          setCheerLevel((c) => Math.min(100, c + (Number(msg.amount) || 12)))
        } else if (msg.type === 'chat') {
          setMessages((prev) => [...prev.slice(-80), msg as ChatMessage])
        } else if (msg.type === 'rtc') {
          setRtcSignal({ from: msg.from, fromName: msg.fromName, signal: msg.signal })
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
      if (lightTimer.current) clearTimeout(lightTimer.current)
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
    messages,
    audienceColor,
    cheerLevel,
    rtcSignal,
    react: (emoji: string) => send({ type: 'react', emoji }),
    setSong: (index: number) => send({ type: 'song', index }),
    ad: (m: object) => send({ type: 'ad', ...m }),
    loadPlaylist: (url: string, mode: 'replace' | 'append' = 'replace') => {
      setLoadingPlaylist(true)
      send({ type: 'playlist', url, mode })
    },
    setStage: (stage: StageConfig, performer?: PerformerConfig) => send({ type: 'stage', stage, performer }),
    sendAvatar: (av: AvatarConfig) => send({ type: 'avatar', avatar: av }),
    sendDance: (move: DanceMove, syncGroup = '') => send({ type: 'dance', move, syncGroup }),
    sendLight: (color: string, effect: string) => {
      setAudienceColor(color)
      if (lightTimer.current) clearTimeout(lightTimer.current)
      lightTimer.current = setTimeout(() => setAudienceColor(null), 2200)
      send({ type: 'light', color, effect })
    },
    sendCheer: () => {
      setCheerLevel((c) => Math.min(100, c + 14))
      send({ type: 'cheer', amount: 14 })
    },
    sendChat: (channel: string, text: string, to?: string | null) => send({ type: 'chat', channel, text, to }),
    sendRtc: (to: string, signal: unknown) => send({ type: 'rtc', to, signal }),
    sendRequest: (title: string, artist: string, url?: string) => send({ type: 'request', title, artist, url }),
    voteRequest: (id: string) => send({ type: 'request_vote', id }),
    clearRequest: (id: string) => send({ type: 'request_clear', id }),
    sendPoll: (m: object) => send({ type: 'poll', ...m }),
    sendBattle: (action: 'start' | 'tap' | 'end', extra?: { side?: 'p1' | 'p2'; opponentName?: string }) =>
      send({ type: 'battle', action, ...extra }),
  }
}

/** A crowd member: customizable hologram avatar with active dance move, sync badge, and bursts. */
function FanAvatar({
  fan,
  isYou,
  bursts,
  still,
  onSelect,
}: {
  fan: Fan
  isYou: boolean
  bursts: Burst[]
  still: boolean
  onSelect: () => void
}) {
  return (
    <button type="button" onClick={onSelect} className="group relative flex cursor-pointer flex-col items-center focus:outline-none">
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
      {fan.syncGroup && (
        <span className="mb-0.5 rounded-full bg-[#9aece6] px-1.5 py-0.2 text-[8px] font-black uppercase text-[#161616]">
          SYNC:{fan.syncGroup}
        </span>
      )}
      <HoloAvatar id={fan.id} seed={fan.seed} avatar={fan.avatar} danceOverride={fan.dance} still={still} className="w-11 transition-transform group-hover:scale-105 sm:w-13" />
      <span
        className={`mt-1 max-w-[6.5rem] truncate rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
          isYou ? 'bg-[#d7ff54] text-[#161616]' : fan.host ? 'bg-[#ff7168] text-[#161616]' : 'bg-white/10 text-white/85 group-hover:bg-white/25'
        }`}
      >
        {fan.host ? '🎧 ' : ''}
        {isYou ? 'You' : fan.name}
        {!fan.host && <span className="ml-1 opacity-60">{fan.device === 'mobile' ? '📱' : '💻'}</span>}
      </span>
    </button>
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

/** The DJ's controls: Music, 3D Stage & AI, Polls & Fan Requests, and Promos. Only rendered for the verified host. */
function DjPanel({
  state,
  loading,
  stage,
  performer,
  tab,
  onTabChange,
  onLoad,
  onPick,
  onAd,
  onStage,
  onPoll,
  onClearRequest,
  onClose,
  top,
  bottom,
}: {
  state: RoomState
  loading: boolean
  stage: StageConfig
  performer: PerformerConfig
  tab: 'music' | 'stage' | 'interact' | 'promos'
  onTabChange: (t: 'music' | 'stage' | 'interact' | 'promos') => void
  onLoad: (url: string, mode: 'replace' | 'append') => void
  onPick: (i: number) => void
  onAd: (m: object) => void
  onStage: (s: StageConfig, p: PerformerConfig) => void
  onPoll: (m: object) => void
  onClearRequest: (id: string) => void
  onClose: () => void
  top: number
  bottom: number
}) {
  const [url, setUrl] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [pollQ, setPollQ] = useState('')
  const [pollOpts, setPollOpts] = useState('Encore Drop, Chill Wave, High BPM')

  const pl = state.playlist
  const requests = state.requests ?? []

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const mode = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'append' && pl ? 'append' : 'replace'
    if (url.trim()) {
      onLoad(url.trim(), mode)
      setUrl('')
    }
  }

  function applyAiStage(e: FormEvent) {
    e.preventDefault()
    if (!aiPrompt.trim()) return
    const res = generateWithHoloAI(aiPrompt)
    onStage(res.stage, res.performer)
    setAiPrompt('')
  }

  function launchPoll(e: FormEvent) {
    e.preventDefault()
    const opts = pollOpts
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!pollQ.trim() || opts.length < 2) return
    onPoll({ action: 'create', question: pollQ.trim(), options: opts })
    setPollQ('')
  }

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      style={{ top: top + 8, bottom: bottom + 8 }}
      className="fixed inset-x-3 z-40 flex flex-col overflow-hidden rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb] text-[#161616] shadow-[8px_8px_0_#d7ff54] sm:inset-x-auto sm:right-4 sm:w-[390px]"
    >
      <div className="flex items-center justify-between border-b-2 border-[#161616] px-4 py-3">
        <p className="font-cond text-2xl font-black uppercase italic leading-none">🎧 DJ booth</p>
        <button type="button" onClick={onClose} aria-label="Close DJ booth" className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-black/10">
          ✕
        </button>
      </div>
      <div className="flex gap-1 border-b-2 border-[#161616] p-1.5 text-[0.58rem] font-bold uppercase">
        {(
          [
            ['music', '♫ Music'],
            ['stage', '🎛️ Stage & AI'],
            ['interact', '📊 Polls'],
            ['promos', '📣 Promos'],
          ] as const
        ).map(([t, label]) => (
          <button key={t} type="button" onClick={() => onTabChange(t)} className={`flex-1 cursor-pointer rounded-full py-2 transition-colors ${tab === t ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'promos' && <PromoTab state={state} onAd={onAd} />}

      {tab === 'stage' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <form onSubmit={applyAiStage} className="grid gap-2 rounded-2xl border-2 border-[#161616] bg-white p-3">
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">✨ AI Live Stage Synth</p>
            <input
              placeholder="e.g. Acid warehouse lasers at 134 BPM"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
            />
            <button type="submit" disabled={!aiPrompt.trim()} className="h-9 cursor-pointer rounded-full bg-[#d7ff54] text-[0.62rem] font-bold uppercase ring-2 ring-[#161616] disabled:opacity-40">
              Generate &amp; Push Live
            </button>
          </form>

          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Stage Presets</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STAGE_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => onStage(p, performer)}
                  className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 text-[0.6rem] font-bold uppercase ${stage.name === p.name ? 'bg-[#d7ff54]' : 'bg-white'}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-bold uppercase">
            <label className="flex items-center justify-between rounded-2xl border-2 border-[#161616] bg-white px-3 py-2">
              Lasers
              <input type="checkbox" checked={stage.laserEnabled} onChange={(e) => onStage({ ...stage, laserEnabled: e.target.checked }, performer)} className="size-4 accent-[#161616]" />
            </label>
            <label className="grid gap-1 rounded-2xl border-2 border-[#161616] bg-white px-3 py-1.5 text-[0.6rem]">
              BPM: {stage.bpm}
              <input type="range" min={75} max={165} value={stage.bpm} onChange={(e) => onStage({ ...stage, bpm: Number(e.target.value) }, performer)} className="accent-[#161616]" />
            </label>
          </div>

          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">3D Hologram Performer</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {PERFORMER_PERSONAS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onStage(stage, { ...performer, persona: p.id })}
                  className={`cursor-pointer rounded-xl border-2 border-[#161616] px-2 py-2 text-[0.6rem] font-bold uppercase ${performer.persona === p.id ? 'bg-[#161616] text-white' : 'bg-white'}`}
                >
                  {p.name.split(' ')[0]}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {(['singing', 'hype', 'riff', 'levitate', 'encore'] as PerformanceMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onStage(stage, { ...performer, mode: m })}
                  className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 text-[0.58rem] font-bold uppercase ${performer.mode === m ? 'bg-[#d7ff54]' : 'bg-white'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'interact' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <form onSubmit={launchPoll} className="grid gap-2 rounded-2xl border-2 border-[#161616] bg-white p-3">
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Launch Crowd Poll</p>
            <input
              required
              maxLength={80}
              placeholder="Question, e.g. Next vibe?"
              value={pollQ}
              onChange={(e) => setPollQ(e.target.value)}
              className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
            />
            <input
              required
              placeholder="Comma-separated options"
              value={pollOpts}
              onChange={(e) => setPollOpts(e.target.value)}
              className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
            />
            <div className="flex gap-2">
              <button type="submit" className="h-9 flex-1 cursor-pointer rounded-full bg-[#161616] text-[0.62rem] font-bold uppercase text-white">
                Start Poll
              </button>
              {state.poll?.open && (
                <button type="button" onClick={() => onPoll({ action: 'close' })} className="h-9 cursor-pointer rounded-full border-2 border-[#161616] px-3 text-[0.62rem] font-bold uppercase">
                  Close
                </button>
              )}
            </div>
          </form>

          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Top Fan Song Requests ({requests.length})</p>
            <ul className="mt-2 space-y-2">
              {requests
                .slice()
                .sort((a, b) => b.votes.length - a.votes.length)
                .map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#161616] bg-white p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{r.title}</p>
                      <p className="truncate text-[0.6rem] opacity-65">
                        {r.artist} · ▲ {r.votes.length}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {r.url && (
                        <button
                          type="button"
                          onClick={() => onLoad(r.url!, pl ? 'append' : 'replace')}
                          className="cursor-pointer rounded-full bg-[#d7ff54] px-2.5 py-1 text-[0.58rem] font-bold uppercase ring-1 ring-[#161616]"
                        >
                          Queue
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onClearRequest(r.id)}
                        className="cursor-pointer rounded-full px-2 py-1 text-xs hover:bg-[#ff7168]/40"
                        aria-label="Clear request"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              {requests.length === 0 && <li className="text-xs text-black/55">No fan song requests yet.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'music' && (
        <>
          <form onSubmit={submit} className="grid gap-2 border-b-2 border-[#161616] p-4">
            <label className="text-[0.6rem] font-bold uppercase tracking-[0.14em]" htmlFor="pl-url">
              Music link: YouTube, SoundCloud, Spotify or audio file
            </label>
            <div className="flex gap-2">
              <input
                id="pl-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste a playlist, video or track link"
                className="h-11 min-w-0 flex-1 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-semibold outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" value="replace" disabled={loading || !url.trim()} className="h-10 flex-1 cursor-pointer rounded-full bg-[#161616] text-[0.65rem] font-bold uppercase text-white disabled:opacity-40">
                {loading ? 'Loading…' : 'Play now'}
              </button>
              <button type="submit" value="append" disabled={loading || !url.trim() || !pl} className="h-10 flex-1 cursor-pointer rounded-full border-2 border-[#161616] text-[0.65rem] font-bold uppercase disabled:opacity-40">
                + Add to queue
              </button>
            </div>
            <p className="text-[0.65rem] leading-snug text-black/55">
              <b>Full songs:</b> YouTube (videos + playlists), SoundCloud, or any https .mp3/.m4a link. Spotify plays 30-second previews for listeners who aren’t signed in to Spotify.
            </p>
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
                        <span className="block truncate text-xs opacity-60">
                          {SOURCE_LABEL[sourceOf(t)]} · {t.artist}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="p-4 text-sm text-black/60">No music yet. Paste a Spotify, YouTube, SoundCloud, or audio link above.</p>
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
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatarConfig())
  const [unlocked] = useState<string[]>(() => loadUnlocked())
  const [syncGroup, setSyncGroup] = useState('')
  const [localStage] = useState<StageConfig>(() => loadStageConfig())
  const [localPerformer] = useState<PerformerConfig>(() => loadPerformerConfig())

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
  const [boothTab, setBoothTab] = useState<'music' | 'stage' | 'interact' | 'promos'>('music')
  const [leftDrawer, setLeftDrawer] = useState<'comms' | 'interact' | null>(null)
  const [dmTarget, setDmTarget] = useState<{ id: string; name: string } | null>(null)
  const [selectedFan, setSelectedFan] = useState<Fan | null>(null)
  const [avatarModal, setAvatarModal] = useState(false)
  const [bigQr, setBigQr] = useState(false)
  const [joinStep, setJoinStep] = useState<1 | 2>(1)
  const [guideOpen, setGuideOpen] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 640 && localStorage.getItem('holostage:guideDismissed') !== '1',
  )
  const [didReactOrLight, setDidReactOrLight] = useState(false)
  const [didDance, setDidDance] = useState(false)
  const [didComms, setDidComms] = useState(false)
  const [didInteract, setDidInteract] = useState(false)
  const [didQr, setDidQr] = useState(false)

  useEffect(() => {
    getConcert(code).then(setConcert)
  }, [code])
  useEffect(() => void loadSpotifyApi(), [])

  const ownsIt = !!session && !!concert && session.user.id === concert.host_id
  const token = ownsIt ? session.access_token : null
  const room = useRoom(code.toUpperCase(), session === undefined ? null : name, token, avatar)
  const track = room.state.playlist?.tracks[room.state.index] ?? null
  const count = room.state.playlist?.tracks.length ?? 0

  const activeStage = room.state.stage ?? (room.isHost ? localStage : DEFAULT_STAGE)
  const activePerformer = room.state.performer ?? (room.isHost ? localPerformer : DEFAULT_PERFORMER)

  const next = () => {
    if (count) room.setSong((room.state.index + 1) % count)
  }
  const prev = () => {
    if (count) room.setSong(Math.max(0, room.state.index - 1))
  }
  const shuffle = () => {
    if (count > 1) room.setSong((room.state.index + 1 + Math.floor(Math.random() * (count - 1))) % count)
  }
  const [help, setHelp] = useState(false)

  const onKey = useRef<(e: KeyboardEvent) => void>(() => {})
  onKey.current = (e) => {
    const t = e.target as HTMLElement | null
    if (e.metaKey || e.ctrlKey || e.altKey || t?.closest('input, textarea, select, [contenteditable="true"]')) return
    const k = e.key.toLowerCase()
    if (k === 'escape') {
      setHelp(false)
      setBigQr(false)
      setAvatarModal(false)
      setSelectedFan(null)
      return
    }
    if (k === '?' || (k === '/' && e.shiftKey)) setHelp((h) => !h)
    else if (k === 'm') setMusic((m) => !m)
    else if (!room.isHost) return
    else if (k === 'arrowright' || k === 'n') next()
    else if (k === 'arrowleft' || k === 'p') prev()
    else if (k === 's') shuffle()
    else if (k === 'b') setBooth((b) => !b)
    else if (k === 'q') setBigQr((q) => !q)
    else if (/^[0-9]$/.test(k)) {
      const i = k === '0' ? 9 : Number(k) - 1
      if (i < count) room.setSong(i)
    } else return
    e.preventDefault()
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  const mobile = room.fans.filter((f) => f.device === 'mobile' && !f.host).length
  const [spot, closeSpot] = useSpotlight(room.state)
  const tickerAds = room.state.ticker ? room.state.ads ?? [] : []
  const url = roomUrl(code.toUpperCase())

  function join(e: FormEvent) {
    e.preventDefault()
    const n = draft.trim().slice(0, 24)
    if (!n) return
    localStorage.setItem('holostage:name', n)
    markJourneyStepDone('concert')
    setName(n)
  }

  function updateMyAvatar(patch: Partial<AvatarConfig>) {
    const nextAv = { ...avatar, ...patch }
    setAvatar(nextAv)
    saveAvatarConfig(nextAv)
    room.sendAvatar(nextAv)
  }

  function performDance(move: DanceMove, group = syncGroup) {
    setSyncGroup(group)
    setDidDance(true)
    updateMyAvatar({ dance: move })
    room.sendDance(move, group)
  }

  function dismissGuide() {
    setGuideOpen(false)
    localStorage.setItem('holostage:guideDismissed', '1')
  }

  const guideSteps = room.isHost
    ? [
        {
          id: 'music',
          label: '1. Queue music track or playlist',
          done: count > 0,
          action: () => {
            setBooth(true)
            setBoothTab('music')
          },
        },
        {
          id: 'qr',
          label: '2. Show room QR for fans',
          done: didQr || room.fans.length > 1,
          action: () => {
            setBigQr(true)
            setDidQr(true)
          },
        },
        {
          id: 'stage',
          label: '3. Tune 3D stage & hologram',
          done: !!room.state.stage,
          action: () => {
            setBooth(true)
            setBoothTab('stage')
          },
        },
        {
          id: 'poll',
          label: '4. Launch a poll or promo',
          done: !!room.state.poll || (room.state.ads?.length ?? 0) > 0,
          action: () => {
            setBooth(true)
            setBoothTab('interact')
          },
        },
      ]
    : [
        {
          id: 'react',
          label: '1. Drop a reaction or stage light',
          done: didReactOrLight,
          action: () => {
            room.react('🔥')
            setDidReactOrLight(true)
          },
        },
        {
          id: 'dance',
          label: '2. Pick a dance or sync squad',
          done: didDance,
          action: () => setLeftDrawer('interact'),
        },
        {
          id: 'comms',
          label: '3. Say hi in chat or voice',
          done: didComms,
          action: () => {
            setLeftDrawer('comms')
            setDidComms(true)
          },
        },
        {
          id: 'interact',
          label: '4. Request a song or vote',
          done: didInteract,
          action: () => setLeftDrawer('interact'),
        },
      ]
  const guideDoneCount = guideSteps.filter((s) => s.done).length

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
        <div className="relative z-10 w-full max-w-md">
          <p className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.14em]">
            <span className="size-2 animate-pulse rounded-full bg-[#ff3b30] motion-reduce:animate-none" />
            Live concert · {concert.code} · Check-in {joinStep}/2
          </p>
          <h1 className="rv-head mt-4 break-words text-[clamp(3.2rem,15vw,6rem)] italic leading-[0.8]">
            {concert.title}
          </h1>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            {ownsIt ? 'You’re the DJ for this concert. Confirm your look, then enter to open the DJ booth.' : '2 quick steps to step into the crowd live.'}
          </p>

          <div className="mt-5 rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-4 shadow-[7px_7px_0_#161616] backdrop-blur">
            <div className="flex items-center gap-1.5 border-b-2 border-[#161616]/15 pb-3 text-[0.6rem] font-bold uppercase">
              <button
                type="button"
                onClick={() => setJoinStep(1)}
                className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 ${joinStep === 1 ? 'bg-[#161616] text-[#d7ff54]' : 'bg-[#d7ff54]'}`}
              >
                {joinStep > 1 ? '✓ 1. Avatar & Move' : '1. Avatar & Move'}
              </button>
              <button
                type="button"
                onClick={() => setJoinStep(2)}
                className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 ${joinStep === 2 ? 'bg-[#161616] text-[#d7ff54]' : 'bg-white'}`}
              >
                2. Stage Name &amp; Enter
              </button>
            </div>

            {joinStep === 1 ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#161616] bg-white p-3">
                  <HoloAvatar id="join-preview" seed="join" avatar={avatar} still={still} className="w-12 shrink-0" />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-bold uppercase">Your Holo Avatar</p>
                    <p className="truncate opacity-70">{avatar.outfit} · {avatar.hair} · {avatar.accessory}</p>
                  </div>
                  <a href="/studio?tab=avatar" className="shrink-0 rounded-full bg-[#161616] px-3 py-1.5 text-[0.6rem] font-bold uppercase text-white">
                    Customize
                  </a>
                </div>
                <div>
                  <p className="text-[0.58rem] font-bold uppercase tracking-[0.12em] opacity-70">Pick Opening Dance</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {DANCE_MOVES.filter((d) => !d.locked || isUnlocked(`dance:${d.id}`, unlocked)).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => updateMyAvatar({ dance: d.id })}
                        className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 text-[0.58rem] font-bold uppercase ${avatar.dance === d.id ? 'bg-[#d7ff54]' : 'bg-white'}`}
                      >
                        {d.emoji} {d.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setJoinStep(2)}
                  className="flex h-12 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-5 pr-1.5 text-[0.72rem] font-bold uppercase"
                >
                  Next: Enter Stage Name
                  <i className="grid size-9 place-items-center rounded-full bg-[#161616] text-white">
                    <Arrow className="w-4" />
                  </i>
                </button>
              </div>
            ) : (
              <form onSubmit={join} className="mt-4 space-y-3">
                <input
                  autoFocus
                  required
                  maxLength={24}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Your stage name"
                  className="h-14 w-full rounded-full border-2 border-[#161616] bg-white px-6 text-lg font-bold outline-none placeholder:font-medium placeholder:text-black/40"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setJoinStep(1)}
                    className="h-14 cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 text-[0.68rem] font-bold uppercase"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    className="flex h-14 flex-1 cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616]"
                  >
                    {ownsIt ? 'Enter as DJ' : 'Enter the concert'}
                    <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
                      <Arrow className="w-5" />
                    </i>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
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
            style={{
              rotate: r,
              background: room.audienceColor
                ? `linear-gradient(to bottom, ${room.audienceColor}88, transparent)`
                : `linear-gradient(to bottom, ${['rgba(154,236,230,0.4)', 'rgba(255,113,104,0.4)', 'rgba(198,173,255,0.4)', 'rgba(215,255,84,0.3)'][i]}, transparent)`,
            }}
            animate={still ? undefined : { rotate: [r - 8, r + 8, r - 8] }}
            transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>

      {/* HUD */}
      <header ref={headerRef} className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <a href={ownsIt ? '/dj' : '/'} className="flex min-w-0 items-center gap-2 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo invert />
          <span className="truncate">{concert.title}</span>
        </a>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setLeftDrawer((d) => (d === 'comms' ? null : 'comms'))
              setDidComms(true)
            }}
            className={`cursor-pointer rounded-full border-2 px-3 py-1 text-[0.62rem] font-bold uppercase ${leftDrawer === 'comms' ? 'border-[#9aece6] bg-[#9aece6] text-[#161616]' : 'border-white/30 text-white hover:border-white'}`}
          >
            💬 Chat &amp; Voice
          </button>
          <button
            type="button"
            onClick={() => setLeftDrawer((d) => (d === 'interact' ? null : 'interact'))}
            className={`cursor-pointer rounded-full border-2 px-3 py-1 text-[0.62rem] font-bold uppercase ${leftDrawer === 'interact' ? 'border-[#ff7168] bg-[#ff7168] text-[#161616]' : 'border-white/30 text-white hover:border-white'}`}
          >
            🎛️ Crowd &amp; Dance
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen((g) => !g)}
            className={`cursor-pointer rounded-full border-2 px-3 py-1 text-[0.62rem] font-bold uppercase ${guideOpen ? 'border-[#d7ff54] bg-[#d7ff54] text-[#161616]' : 'border-white/30 text-white hover:border-white'}`}
          >
            🧭 Guide {guideDoneCount}/{guideSteps.length}
          </button>
          <button
            type="button"
            onClick={() => setAvatarModal(true)}
            className="hidden cursor-pointer rounded-full border-2 border-white/30 px-3 py-1 text-[0.62rem] font-bold uppercase text-white hover:border-white sm:inline-block"
          >
            🧑‍🚀 Avatar
          </button>
          {room.isHost && (
            <button type="button" onClick={() => setBooth((b) => !b)} className="cursor-pointer rounded-full border-2 border-[#d7ff54] px-3.5 py-1 text-[0.62rem] font-bold uppercase text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
              🎧 DJ booth
            </button>
          )}
          <button type="button" onClick={() => setHelp(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" className="hidden size-8 cursor-pointer place-items-center rounded-full border-2 border-white/30 text-xs font-bold text-white/70 hover:border-white hover:text-white sm:grid">
            ?
          </button>
          <div className="flex items-center gap-2 rounded-full bg-[#d7ff54] px-3 py-1.5 text-[0.62rem] font-bold uppercase text-[#161616]">
            <span className={`size-2 rounded-full ${room.status === 'live' ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-[#161616]/40'}`} />
            <span className="font-cond text-base font-black italic leading-none tabular-nums">{room.fans.length}</span> live
            <span className="hidden text-black/55 min-[420px]:inline">· 📱 {mobile}</span>
          </div>
        </div>
      </header>

      {/* Stage */}
      <section style={{ paddingTop: tickerH }} className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
        <div className="relative w-[min(17.5rem,38dvh)] sm:w-80">
          <Suspense fallback={<div className="aspect-[4/5] w-full" />}>
            <Hologram3D
              still={still}
              stage={activeStage}
              performer={activePerformer}
              audienceColor={room.audienceColor}
              cheerLevel={room.cheerLevel}
              className="aspect-[4/5] w-full [filter:drop-shadow(0_0_12px_rgba(154,236,230,0.6))]"
            />
          </Suspense>
        </div>

        {/* Live Dance Battle / Cheer Status Banner */}
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2 px-4">
          <span className="rounded-full border border-white/20 bg-black/50 px-3 py-0.5 text-[0.58rem] font-bold uppercase tracking-wider text-[#d7ff54]">
            🔥 Hype {room.cheerLevel}%
          </span>
          {room.state.poll?.open && (
            <button
              type="button"
              onClick={() => setLeftDrawer('interact')}
              className="cursor-pointer rounded-full bg-[#ff7168] px-3 py-0.5 text-[0.58rem] font-bold uppercase text-[#161616]"
            >
              📊 Poll Live: {room.state.poll.question}
            </button>
          )}
          {room.state.battle && Date.now() < room.state.battle.endsAt && (
            <button
              type="button"
              onClick={() => setLeftDrawer('interact')}
              className="cursor-pointer rounded-full bg-[#9aece6] px-3 py-0.5 text-[0.58rem] font-bold uppercase text-[#161616]"
            >
              ⚡ Battle: {room.state.battle.p1.name} ({room.state.battle.p1.score}) vs {room.state.battle.p2.name} ({room.state.battle.p2.score})
            </button>
          )}
        </div>

        <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-[#ff7168]">
          {track ? `Now playing · ${room.state.index + 1}/${room.state.playlist!.tracks.length}` : room.isHost ? 'Open the DJ booth to pick music' : 'Waiting for the DJ'}
        </p>
        <div className="flex max-w-full items-center gap-3 px-4">
          {room.isHost && track && (
            <button type="button" aria-label="Previous track" onClick={prev} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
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
            <button type="button" aria-label="Next track" onClick={next} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#d7ff54] text-[#d7ff54] hover:bg-[#d7ff54] hover:text-[#161616]">
              <Arrow className="w-4" />
            </button>
          )}
        </div>
        {!room.isHost && <p className="mt-2 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-white/40">🔒 The DJ controls the music · Tap any fan to sync dance or DM</p>}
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
                  <FanAvatar
                    fan={f}
                    isYou={f.id === room.you}
                    bursts={room.bursts.filter((b) => b.from === f.id)}
                    still={still}
                    onSelect={() => {
                      if (f.id === room.you) setAvatarModal(true)
                      else setSelectedFan(f)
                    }}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {room.fans.length <= 1 && room.status === 'live' && (
            <p className="pb-6 pt-3 text-center text-[0.7rem] font-bold uppercase tracking-[0.1em] text-white/50">It’s just you so far. Scan the code to fill the room.</p>
          )}
        </div>
      </section>

      {/* Left Drawers: Comms / Crowd Interactive */}
      <AnimatePresence>
        {leftDrawer === 'comms' && (
          <CommsDrawer
            fans={room.fans}
            you={room.you}
            messages={room.messages}
            initialDmTarget={dmTarget}
            onSendChat={room.sendChat}
            onSendRtc={room.sendRtc}
            rtcSignal={room.rtcSignal}
            onClose={() => setLeftDrawer(null)}
            top={headerH + tickerH}
            bottom={dockH}
          />
        )}
        {leftDrawer === 'interact' && (
          <InteractDrawer
            you={room.you}
            activeDance={avatar.dance}
            syncGroup={syncGroup}
            requests={room.state.requests ?? []}
            poll={room.state.poll ?? null}
            battle={room.state.battle ?? null}
            cheerLevel={room.cheerLevel}
            onDance={performDance}
            onLight={(color, effect) => {
              setDidReactOrLight(true)
              room.sendLight(color, effect)
            }}
            onCheer={() => {
              setDidReactOrLight(true)
              room.sendCheer()
            }}
            onRequest={(title, artist, u) => {
              setDidInteract(true)
              room.sendRequest(title, artist, u)
            }}
            onVoteRequest={(id) => {
              setDidInteract(true)
              room.voteRequest(id)
            }}
            onVotePoll={(optionId) => {
              setDidInteract(true)
              room.sendPoll({ action: 'vote', optionId })
            }}
            onBattle={(action, extra) => {
              setDidInteract(true)
              room.sendBattle(action, extra)
            }}
            onClose={() => setLeftDrawer(null)}
            top={headerH + tickerH}
            bottom={dockH}
          />
        )}
      </AnimatePresence>

      {/* DJ Booth (Right Drawer) */}
      <AnimatePresence>
        {room.isHost && booth && (
          <DjPanel
            state={room.state}
            loading={room.loadingPlaylist}
            stage={activeStage}
            performer={activePerformer}
            tab={boothTab}
            onTabChange={setBoothTab}
            onLoad={room.loadPlaylist}
            onPick={room.setSong}
            onAd={room.ad}
            onStage={room.setStage}
            onPoll={room.sendPoll}
            onClearRequest={room.clearRequest}
            onClose={() => setBooth(false)}
            top={headerH + tickerH}
            bottom={dockH}
          />
        )}
      </AnimatePresence>

      {/* Guided Room Checklist */}
      <AnimatePresence>
        {guideOpen && !leftDrawer && (
          <motion.aside
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}
            style={{ top: headerH + tickerH + 8 }}
            className="fixed left-3 z-30 w-[min(270px,calc(100vw-24px))] rounded-[22px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-3.5 text-[#161616] shadow-[6px_6px_0_#d7ff54] backdrop-blur sm:left-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">
                🧭 {room.isHost ? 'DJ Show Checklist' : 'Fan Quick Guide'} · {guideDoneCount}/{guideSteps.length}
              </p>
              <button
                type="button"
                onClick={dismissGuide}
                aria-label="Close guide"
                className="grid size-6 cursor-pointer place-items-center rounded-full text-xs font-bold hover:bg-black/10"
              >
                ✕
              </button>
            </div>
            <ul className="mt-2.5 grid gap-1.5">
              {guideSteps.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={s.action}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-[#161616] px-2.5 py-2 text-left text-[0.66rem] font-bold transition-colors ${
                      s.done ? 'bg-[#161616] text-[#d7ff54]' : 'bg-white hover:bg-[#d7ff54]'
                    }`}
                  >
                    <span className={s.done ? 'line-through opacity-80' : ''}>{s.label}</span>
                    <span className="shrink-0 text-[0.65rem]">{s.done ? '✓' : '→'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.aside>
        )}
      </AnimatePresence>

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

      {/* Fan Action Modal (Sync Dance / DM / Challenge to Battle) */}
      <AnimatePresence>
        {selectedFan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedFan(null)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-5 text-[#161616] shadow-[10px_10px_0_#d7ff54]">
              <div className="flex items-center gap-3">
                <HoloAvatar id={selectedFan.id} seed={selectedFan.seed} avatar={selectedFan.avatar} danceOverride={selectedFan.dance} still={still} className="w-12" />
                <div>
                  <p className="font-cond text-2xl font-black uppercase italic leading-none">{selectedFan.name}</p>
                  <p className="text-xs opacity-65">Move: {selectedFan.dance ?? 'bounce'}</p>
                </div>
              </div>
              <div className="mt-4 grid gap-2 text-[0.68rem] font-bold uppercase">
                <button
                  type="button"
                  onClick={() => {
                    performDance(selectedFan.dance ?? 'bounce', selectedFan.syncGroup || selectedFan.name.slice(0, 8).toUpperCase())
                    setSelectedFan(null)
                  }}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#d7ff54] py-2.5"
                >
                  💃 Sync Dance With {selectedFan.name}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDmTarget({ id: selectedFan.id, name: selectedFan.name })
                    setLeftDrawer('comms')
                    setSelectedFan(null)
                  }}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-white py-2.5"
                >
                  💬 Direct Message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    room.sendBattle('start', { opponentName: selectedFan.name })
                    setLeftDrawer('interact')
                    setSelectedFan(null)
                  }}
                  className="cursor-pointer rounded-full bg-[#161616] py-2.5 text-white"
                >
                  ⚡ Challenge to Dance Battle
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick In-Room Avatar Customizer Modal */}
      <AnimatePresence>
        {avatarModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAvatarModal(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur"
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-5 text-[#161616] shadow-[10px_10px_0_#d7ff54]">
              <div className="flex items-center justify-between">
                <p className="rv-head text-3xl italic">Live Avatar</p>
                <button type="button" onClick={() => setAvatarModal(false)} className="cursor-pointer text-sm font-bold">✕</button>
              </div>
              <div className="mt-3 flex items-center gap-4 rounded-2xl border-2 border-[#161616] bg-[#161616] p-3 text-white">
                <HoloAvatar id="modal-av" seed="modal" avatar={avatar} still={still} className="w-16" />
                <div className="text-xs">
                  <p className="font-bold uppercase text-[#d7ff54]">Live Synced</p>
                  <p className="opacity-75">Changes update your avatar for everyone in the room.</p>
                </div>
              </div>
              <div className="mt-3 space-y-2.5 text-[0.6rem] font-bold uppercase">
                <div className="flex flex-wrap gap-1">
                  {AVATAR_PALETTES.map((p) => (
                    <button key={p.id} type="button" onClick={() => updateMyAvatar({ paletteId: p.id })} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${avatar.paletteId === p.id ? 'bg-[#161616] text-white' : 'bg-white'}`}>
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {AVATAR_HAIR_OPTIONS.map((h) => (
                    <button key={h.id} type="button" onClick={() => updateMyAvatar({ hair: h.id })} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${avatar.hair === h.id ? 'bg-[#d7ff54]' : 'bg-white'}`}>
                      {h.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {AVATAR_OUTFIT_OPTIONS.filter((o) => !o.locked || isUnlocked(`outfit:${o.id}`, unlocked)).map((o) => (
                    <button key={o.id} type="button" onClick={() => updateMyAvatar({ outfit: o.id })} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${avatar.outfit === o.id ? 'bg-[#d7ff54]' : 'bg-white'}`}>
                      {o.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {AVATAR_ACCESSORY_OPTIONS.filter((a) => !a.locked || isUnlocked(`accessory:${a.id}`, unlocked)).map((a) => (
                    <button key={a.id} type="button" onClick={() => updateMyAvatar({ accessory: a.id })} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${avatar.accessory === a.id ? 'bg-[#d7ff54]' : 'bg-white'}`}>
                      {a.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {AVATAR_EXPRESSION_OPTIONS.map((ex) => (
                    <button key={ex.id} type="button" onClick={() => updateMyAvatar({ expression: ex.id })} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${avatar.expression === ex.id ? 'bg-[#161616] text-white' : 'bg-white'}`}>
                      {ex.glyph}
                    </button>
                  ))}
                </div>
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

      {/* Bottom dock */}
      <div ref={dockRef} className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-center gap-3 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:justify-between sm:p-4 [&>*]:pointer-events-auto">
        <div className="flex w-full flex-col items-center gap-3 sm:w-[390px] sm:items-start">
          <div
            aria-hidden={!(music && track)}
            className={
              music && track
                ? 'w-full overflow-hidden rounded-2xl border-2 border-[#161616] bg-[#161616] shadow-[6px_6px_0_#d7ff54]'
                : 'pointer-events-none absolute -left-[9999px] w-[380px] opacity-0'
            }
          >
            <VenuePlayer track={track} onEnded={room.isHost ? next : undefined} />
          </div>
          <div className="flex items-center gap-1 rounded-full border-2 border-[#d7ff54] bg-[#161616]/85 p-1 backdrop-blur-md">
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
              <motion.button
                key={r}
                type="button"
                aria-label={`Send ${r}`}
                whileTap={{ scale: 0.8 }}
                onClick={() => {
                  setDidReactOrLight(true)
                  room.react(r)
                }}
                className="grid size-10 cursor-pointer place-items-center rounded-full text-xl hover:bg-white/10 sm:size-11"
              >
                {r}
              </motion.button>
            ))}
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={() => {
                setDidReactOrLight(true)
                room.sendCheer()
              }}
              className="ml-1 cursor-pointer rounded-full bg-[#d7ff54] px-3 py-2 text-[0.6rem] font-black uppercase text-[#161616]"
              title="Virtual Cheer"
            >
              📣 Cheer
            </motion.button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setBigQr(true)
            setDidQr(true)
          }}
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

      {/* Keyboard shortcuts */}
      <AnimatePresence>
        {help && (
          <motion.div
            role="dialog"
            aria-label="Keyboard shortcuts"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHelp(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6 backdrop-blur"
          >
            <motion.div
              initial={{ scale: still ? 1 : 0.95, y: still ? 0 : 10 }}
              animate={{ scale: 1, y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-6 text-[#161616] shadow-[10px_10px_0_#d7ff54]"
            >
              <p className="rv-head text-4xl italic leading-none">Shortcuts</p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
                {[
                  ...(room.isHost
                    ? [
                        ['← →', 'Previous / next track'],
                        ['1 – 9, 0', 'Jump to track 1–10'],
                        ['S', 'Shuffle to a random track'],
                        ['B', 'Open / close DJ booth'],
                        ['Q', 'Full-screen QR'],
                      ]
                    : []),
                  ['M', 'Show / hide music player'],
                  ['?', 'This help'],
                  ['Esc', 'Close overlays'],
                ].map(([k, d]) => (
                  <div key={k} className="contents">
                    <dt>
                      <kbd className="inline-block min-w-8 rounded-lg border-2 border-[#161616] bg-white px-2 py-0.5 text-center font-mono text-xs font-bold shadow-[2px_2px_0_#161616]">{k}</kbd>
                    </dt>
                    <dd className="font-semibold">{d}</dd>
                  </div>
                ))}
              </dl>
              {room.isHost && <p className="mt-4 text-xs text-black/55">Tracks auto-advance when one ends (while this DJ screen is open).</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
