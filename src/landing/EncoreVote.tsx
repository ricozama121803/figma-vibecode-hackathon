import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { encoreSongs, type Song } from '../data/concert'

/** Live "vote the encore" poll: other fans' votes tick in; you get one vote. */
export default function EncoreVote() {
  const still = useReducedMotion() ?? false
  const [songs, setSongs] = useState<Song[]>(encoreSongs)
  const [myVote, setMyVote] = useState<string | null>(null)
  const total = songs.reduce((sum, s) => sum + s.votes, 0)
  const leader = songs.reduce((a, b) => (b.votes > a.votes ? b : a))

  useEffect(() => {
    const t = setInterval(() => {
      setSongs((all) => all.map((s) => ({ ...s, votes: s.votes + Math.floor(Math.random() * 18) })))
    }, 1200)
    return () => clearInterval(t)
  }, [])

  function vote(id: string) {
    if (myVote) return
    setMyVote(id)
    setSongs((all) => all.map((s) => (s.id === id ? { ...s, votes: s.votes + 1 } : s)))
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff4fd8]">
            <span className="size-2 animate-pulse rounded-full bg-[#ff4fd8] motion-reduce:animate-none" /> Live vote
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold">Pick the encore</h3>
        </div>
        <p className="text-right text-xs text-white/50">
          <span className="block font-display text-lg font-bold tabular-nums text-white">{total.toLocaleString()}</span>
          votes
        </p>
      </div>

      <ul className="mt-6 grid gap-3">
        {songs.map((s) => {
          const pct = Math.round((s.votes / total) * 100)
          const mine = myVote === s.id
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => vote(s.id)}
                disabled={!!myVote && !mine}
                aria-pressed={mine}
                className={`relative w-full cursor-pointer overflow-hidden rounded-2xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5ef2ff] disabled:cursor-default ${
                  mine ? 'border-[#5ef2ff]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <motion.span
                  aria-hidden
                  className="absolute inset-0 origin-left bg-[linear-gradient(90deg,rgba(94,242,255,0.25),rgba(255,79,216,0.25))]"
                  animate={{ scaleX: pct / 100 }}
                  transition={still ? { duration: 0 } : { type: 'spring', duration: 0.6, bounce: 0 }}
                />
                <span className="relative flex items-center justify-between gap-3">
                  <span className="font-medium">
                    {s.title}
                    {s.id === leader.id && <span className="ml-2 text-xs text-[#ffd36e]">★ leading</span>}
                    {mine && <span className="ml-2 text-xs text-[#5ef2ff]">your vote</span>}
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums">{pct}%</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-xs text-white/40">{myVote ? 'Vote locked in. Watch the stage change when it wins.' : 'Tap a song. One vote per fan.'}</p>
    </div>
  )
}
