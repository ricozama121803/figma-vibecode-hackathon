import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { CONCERT_WS_URL, joinUrl } from '../lib/urls'

export type LiveRoom = { code: string; title: string; fans: number; track: { title: string; artist: string } | null; cover: string | null }

/** Live concerts (rooms whose DJ is connected), pushed in real time by the WebSocket backend. */
export function useLobby() {
  const [rooms, setRooms] = useState<LiveRoom[] | null>(null)
  const [online, setOnline] = useState(false)
  useEffect(() => {
    let closed = false
    let ws: WebSocket
    let retry: ReturnType<typeof setTimeout>
    const connect = () => {
      ws = new WebSocket(`${CONCERT_WS_URL}?${new URLSearchParams({ room: 'MAIN', name: 'landing', seed: 'landing', device: 'spectator' })}`)
      ws.onopen = () => {
        setOnline(true)
        ws.send(JSON.stringify({ type: 'lobby' }))
      }
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.type === 'lobby') setRooms(m.rooms)
      }
      ws.onclose = () => {
        setOnline(false)
        if (!closed) retry = setTimeout(connect, 3000)
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(retry)
      ws?.close()
    }
  }, [])
  return { rooms, online }
}

/** Hero card: the live concert directory. Each row joins that room. */
export default function LiveConcerts({ rooms, online }: { rooms: LiveRoom[] | null; online: boolean }) {
  const still = useReducedMotion() ?? false
  const total = rooms?.reduce((n, r) => n + r.fans, 0) ?? 0

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <motion.div
        initial={{ opacity: 0, y: still ? 0 : 30, rotate: still ? 0 : -3 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ type: 'spring', duration: 0.6, bounce: 0.3 }}
        className="relative rounded-[36px] border-2 border-[#161616] bg-[#161616] p-3 text-white shadow-[12px_12px_0_#161616]"
      >
        <div className="flex items-center justify-between px-3 pb-3 pt-1 text-[0.62rem] font-bold uppercase tracking-[0.14em]">
          <span className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${online ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-white/40'}`} />
            Live now
          </span>
          <span className="text-[#d7ff54]">
            {rooms?.length ?? 0} {rooms?.length === 1 ? 'concert' : 'concerts'} · {total} fans
          </span>
        </div>

        <ul className="grid max-h-[340px] gap-2 overflow-y-auto" aria-label="Live concerts">
          <AnimatePresence initial={false}>
            {rooms?.map((r) => (
              <motion.li key={r.code} layout={!still} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <a href={`/c/${r.code}`} className="group flex items-center gap-3 rounded-[22px] bg-white/[0.06] p-2.5 transition-colors hover:bg-[#d7ff54] hover:text-[#161616]">
                  <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#9aece6,#c6adff,#ff7168)]">
                    {r.cover ? <img src={r.cover} alt="" className="size-full object-cover" /> : <span className="font-cond text-2xl font-black italic text-[#161616]">♫</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-cond text-2xl font-black uppercase italic leading-none">{r.title}</span>
                    <span className="mt-1 block truncate text-xs opacity-70">{r.track ? `▶ ${r.track.title} · ${r.track.artist}` : 'DJ is warming up'}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-cond text-2xl font-black italic leading-none tabular-nums">{r.fans}</span>
                    <span className="text-[0.55rem] font-bold uppercase tracking-[0.12em] opacity-60">fans</span>
                  </span>
                </a>
              </motion.li>
            ))}
          </AnimatePresence>
          {rooms?.length === 0 && (
            <li className="rounded-[22px] bg-white/[0.06] p-5 text-center">
              <p className="font-cond text-3xl font-black uppercase italic leading-none">Quiet right now</p>
              <p className="mt-2 text-sm text-white/60">No DJ is live. Be the first.</p>
              <a href="/dj" className="mt-4 inline-block rounded-full bg-[#d7ff54] px-5 py-2.5 text-[0.65rem] font-bold uppercase text-[#161616]">
                Host a concert →
              </a>
            </li>
          )}
          {rooms === null && <li className="p-5 text-center text-sm text-white/50">Finding live concerts…</li>}
        </ul>

        <div className="mt-3 flex items-center gap-3 rounded-[22px] bg-[#d7ff54] p-2 text-[#161616]">
          <div className="rounded-xl bg-white p-1.5">
            <QRCodeSVG value={joinUrl()} size={64} fgColor="#161616" />
          </div>
          <p className="text-[0.7rem] font-bold uppercase leading-snug">
            Got a code from the big screen?
            <a href="/concert" className="block font-cond text-xl font-black italic leading-none underline underline-offset-2">
              Join with code →
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
