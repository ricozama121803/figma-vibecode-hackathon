import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { DANCE_MOVES, isUnlocked, loadUnlocked, type DanceMove } from '../lib/holoState'

export type SongRequest = {
  id: string
  title: string
  artist: string
  url?: string | null
  fromName: string
  votes: string[]
}

export type LivePoll = {
  id: string
  question: string
  open: boolean
  options: { id: string; label: string; votes: string[] }[]
}

export type DanceBattle = {
  id: string
  p1: { name: string; score: number }
  p2: { name: string; score: number }
  endsAt: number
}

const LIGHT_PRESETS = [
  { label: 'Acid Flash', color: '#d7ff54', effect: 'strobe' },
  { label: 'Cyber Aqua', color: '#5ef2ff', effect: 'wash' },
  { label: 'Coral Pulse', color: '#ff7168', effect: 'pulse' },
  { label: 'Lilac Beam', color: '#c6adff', effect: 'wash' },
  { label: 'Hot Magenta', color: '#ff4fd8', effect: 'strobe' },
]

/**
 * Interactive Concert Experience & Dance/Battle Drawer for fans inside /c/:code.
 */
export default function InteractDrawer({
  you,
  activeDance,
  syncGroup,
  requests,
  poll,
  battle,
  cheerLevel,
  onDance,
  onLight,
  onCheer,
  onRequest,
  onVoteRequest,
  onVotePoll,
  onBattle,
  onClose,
  top,
  bottom,
}: {
  you: string | null
  activeDance: DanceMove
  syncGroup: string
  requests: SongRequest[]
  poll: LivePoll | null
  battle: DanceBattle | null
  cheerLevel: number
  onDance: (move: DanceMove, syncGroup?: string) => void
  onLight: (color: string, effect: string) => void
  onCheer: () => void
  onRequest: (title: string, artist: string, url?: string) => void
  onVoteRequest: (id: string) => void
  onVotePoll: (optionId: string) => void
  onBattle: (action: 'start' | 'tap' | 'end', extra?: { side?: 'p1' | 'p2'; opponentName?: string }) => void
  onClose: () => void
  top: number
  bottom: number
}) {
  const [tab, setTab] = useState<'dance' | 'lights' | 'requests'>('dance')
  const [unlocked] = useState<string[]>(() => loadUnlocked())
  const [squadInput, setSquadInput] = useState(syncGroup)
  const [reqTitle, setReqTitle] = useState('')
  const [reqArtist, setReqArtist] = useState('')
  const [reqUrl, setReqUrl] = useState('')

  function submitRequest(e: FormEvent) {
    e.preventDefault()
    if (!reqTitle.trim()) return
    onRequest(reqTitle.trim(), reqArtist.trim() || 'Fan Request', reqUrl.trim() || undefined)
    setReqTitle('')
    setReqArtist('')
    setReqUrl('')
  }

  const totalPollVotes = poll?.options.reduce((s, o) => s + (o.votes?.length ?? 0), 0) ?? 0
  const battleActive = !!battle && Date.now() < battle.endsAt

  return (
    <motion.aside
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      style={{ top: top + 8, bottom: bottom + 8 }}
      className="fixed inset-x-3 z-40 flex flex-col overflow-hidden rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb] text-[#161616] shadow-[8px_8px_0_#ff7168] sm:inset-x-auto sm:left-4 sm:w-[370px]"
    >
      <div className="flex items-center justify-between border-b-2 border-[#161616] px-4 py-3">
        <p className="font-cond text-2xl font-black uppercase italic leading-none">🎛️ Crowd Interactive</p>
        <button type="button" onClick={onClose} aria-label="Close interactive drawer" className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-black/10">
          ✕
        </button>
      </div>

      <div className="flex gap-1 border-b-2 border-[#161616] p-2 text-[0.62rem] font-bold uppercase">
        {(
          [
            ['dance', '💃 Dance & Battle'],
            ['lights', '💡 Lights & Polls'],
            ['requests', `🎵 Requests (${requests.length})`],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex-1 cursor-pointer rounded-full py-2 ${tab === k ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'dance' && (
          <div className="grid gap-4">
            <div>
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Dance Moves</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {DANCE_MOVES.map((m) => {
                  const ok = !m.locked || isUnlocked(`dance:${m.id}`, unlocked)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!ok}
                      onClick={() => onDance(m.id, syncGroup)}
                      className={`cursor-pointer rounded-2xl border-2 border-[#161616] px-3 py-2 text-left text-xs font-bold ${activeDance === m.id ? 'bg-[#d7ff54]' : ok ? 'bg-white hover:bg-white/80' : 'bg-black/10 opacity-50'}`}
                    >
                      {m.emoji} {m.label} {!ok && '🔒'}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#161616] bg-white p-3">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Synchronized Dance Squad</p>
              <p className="mt-1 text-xs text-black/65">Enter the same squad tag as friends to lock dance moves together.</p>
              <div className="mt-2 flex gap-2">
                <input
                  maxLength={18}
                  placeholder="Squad code (e.g. FRONTROW)"
                  value={squadInput}
                  onChange={(e) => setSquadInput(e.target.value.toUpperCase())}
                  className="h-9 min-w-0 flex-1 rounded-full border-2 border-[#161616] px-3 text-xs font-bold uppercase outline-none"
                />
                <button
                  type="button"
                  onClick={() => onDance(activeDance, squadInput.trim())}
                  className="cursor-pointer rounded-full bg-[#161616] px-3.5 text-[0.62rem] font-bold uppercase text-white"
                >
                  Sync
                </button>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#161616] bg-[#161616] p-4 text-white">
              <div className="flex items-center justify-between">
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-[#d7ff54]">⚡ Live Dance Battle</p>
                {battle && (
                  <button type="button" onClick={() => onBattle('end')} className="cursor-pointer text-[0.58rem] uppercase underline opacity-70">
                    Reset
                  </button>
                )}
              </div>
              {battle ? (
                <div className="mt-3">
                  <div className="flex justify-between text-xs font-bold uppercase">
                    <span>{battle.p1.name}: {battle.p1.score}</span>
                    <span>{battle.p2.name}: {battle.p2.score}</span>
                  </div>
                  <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="bg-[#9aece6] transition-all"
                      style={{ width: `${Math.round((battle.p1.score / Math.max(1, battle.p1.score + battle.p2.score)) * 100)}%` }}
                    />
                    <div className="flex-1 bg-[#ff7168]" />
                  </div>
                  {battleActive ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => onBattle('tap', { side: 'p1' })} className="cursor-pointer rounded-full bg-[#9aece6] py-2 text-[0.62rem] font-bold uppercase text-[#161616]">
                        Boost {battle.p1.name} +1
                      </button>
                      <button type="button" onClick={() => onBattle('tap', { side: 'p2' })} className="cursor-pointer rounded-full bg-[#ff7168] py-2 text-[0.62rem] font-bold uppercase text-[#161616]">
                        Boost {battle.p2.name} +1
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-center font-cond text-xl font-black uppercase italic text-[#d7ff54]">
                      Winner: {battle.p1.score >= battle.p2.score ? battle.p1.name : battle.p2.name} 🏆
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onBattle('start', { opponentName: 'Crowd Squad' })}
                  className="mt-3 w-full cursor-pointer rounded-full bg-[#d7ff54] py-2 text-[0.65rem] font-bold uppercase text-[#161616]"
                >
                  Start 15s Dance Battle
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'lights' && (
          <div className="grid gap-4">
            <div className="rounded-2xl border-2 border-[#161616] bg-white p-3">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Audience-Controlled Stage Lighting</p>
              <p className="mt-1 text-xs text-black/65">Tap a lighting cue to flash the 3D hologram &amp; lasers for the whole room.</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {LIGHT_PRESETS.map((l) => (
                  <button
                    key={l.label}
                    type="button"
                    onClick={() => onLight(l.color, l.effect)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#161616] bg-white px-3 py-1.5 text-[0.62rem] font-bold uppercase hover:scale-105"
                  >
                    <span className="size-3 rounded-full border border-[#161616]" style={{ background: l.color }} />
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#161616] bg-[#161616] p-4 text-white">
              <div className="flex items-center justify-between text-xs font-bold uppercase">
                <span>Virtual Cheer Meter</span>
                <span className="text-[#d7ff54]">{cheerLevel}%</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-[linear-gradient(90deg,#9aece6,#d7ff54,#ff7168)] transition-all" style={{ width: `${cheerLevel}%` }} />
              </div>
              <button
                type="button"
                onClick={onCheer}
                className="mt-3 w-full cursor-pointer rounded-full bg-[#d7ff54] py-2 text-[0.68rem] font-bold uppercase text-[#161616]"
              >
                📣 Virtual Cheer / Crowd Roar!
              </button>
            </div>

            <div className="rounded-2xl border-2 border-[#161616] bg-white p-3">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Live Audience Poll</p>
              {poll ? (
                <div className="mt-2">
                  <p className="font-cond text-xl font-black uppercase italic leading-tight">{poll.question}</p>
                  <div className="mt-2.5 grid gap-1.5">
                    {poll.options.map((opt) => {
                      const count = opt.votes?.length ?? 0
                      const pct = totalPollVotes ? Math.round((count / totalPollVotes) * 100) : 0
                      const voted = you ? opt.votes?.includes(you) : false
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!poll.open}
                          onClick={() => onVotePoll(opt.id)}
                          className={`relative overflow-hidden rounded-xl border-2 border-[#161616] px-3 py-2 text-left text-xs font-bold ${voted ? 'bg-[#d7ff54]' : 'bg-white'}`}
                        >
                          <div className="relative z-10 flex justify-between">
                            <span>{opt.label}</span>
                            <span>{pct}% ({count})</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-black/60">No active poll yet — the DJ can launch one from the DJ Booth.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'requests' && (
          <div className="grid gap-4">
            <form onSubmit={submitRequest} className="grid gap-2 rounded-2xl border-2 border-[#161616] bg-white p-3">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">Request a Song</p>
              <input
                required
                maxLength={70}
                placeholder="Track title"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
              />
              <input
                maxLength={50}
                placeholder="Artist (optional)"
                value={reqArtist}
                onChange={(e) => setReqArtist(e.target.value)}
                className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
              />
              <input
                type="url"
                placeholder="Spotify / YouTube link (optional)"
                value={reqUrl}
                onChange={(e) => setReqUrl(e.target.value)}
                className="h-9 rounded-full border-2 border-[#161616] px-3 text-xs font-semibold outline-none"
              />
              <button type="submit" className="h-9 cursor-pointer rounded-full bg-[#161616] text-[0.65rem] font-bold uppercase text-white">
                Send Song Request
              </button>
            </form>

            <ul className="space-y-2">
              {requests
                .slice()
                .sort((a, b) => b.votes.length - a.votes.length)
                .map((r) => {
                  const voted = you ? r.votes.includes(you) : false
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#161616] bg-white p-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{r.title}</p>
                        <p className="truncate text-[0.62rem] opacity-65">
                          {r.artist} · by {r.fromName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onVoteRequest(r.id)}
                        className={`shrink-0 cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 text-[0.62rem] font-bold ${voted ? 'bg-[#d7ff54]' : 'bg-white'}`}
                      >
                        ▲ {r.votes.length}
                      </button>
                    </li>
                  )
                })}
              {requests.length === 0 && <li className="text-center text-xs text-black/55">No requests yet. Drop the first track idea above!</li>}
            </ul>
          </div>
        )}
      </div>
    </motion.aside>
  )
}
