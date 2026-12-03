import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { CONCERT_WS_URL, concertUrl } from '../lib/urls'

type Fan = { id: string; name: string; device: string }

/** Watches the live concert room as a spectator (not shown in the crowd): who's in + reactions. */
function useRoom() {
  const [fans, setFans] = useState<Fan[]>([])
  const [live, setLive] = useState(false)
  const [pulse, setPulse] = useState<{ key: number; emoji: string } | null>(null)

  useEffect(() => {
    let closed = false
    let ws: WebSocket
    let retry: ReturnType<typeof setTimeout>
    let n = 0
    const connect = () => {
      ws = new WebSocket(`${CONCERT_WS_URL}?${new URLSearchParams({ name: 'landing', seed: 'landing', device: 'spectator' })}`)
      ws.onopen = () => {
        setLive(true)
        ws.send(JSON.stringify({ type: 'hello' }))
      }
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.type === 'roster') setFans(m.roster)
        if (m.type === 'react') setPulse({ key: n++, emoji: m.emoji })
      }
      ws.onclose = () => {
        setLive(false)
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
  return { fans, live, pulse }
}

/** The hero centerpiece: scan to enter the holographic concert room. */
export default function RoomQR() {
  const still = useReducedMotion() ?? false
  const { fans, live, pulse } = useRoom()
  const url = concertUrl()

  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {/* Pulsing rings behind the card */}
      {!still &&
        [0, 1].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute inset-0 rounded-[36px] border-2 border-[#161616]"
            animate={{ scale: [1, 1.12], opacity: [0.5, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: i * 1.2 }}
          />
        ))}

      <motion.div
        initial={{ opacity: 0, y: still ? 0 : 30, rotate: still ? 0 : -4 }}
        animate={{ opacity: 1, y: 0, rotate: -2 }}
        whileHover={still ? undefined : { rotate: 0, scale: 1.02 }}
        transition={{ type: 'spring', duration: 0.6, bounce: 0.3 }}
        className="relative rounded-[36px] border-2 border-[#161616] bg-[#161616] p-3 shadow-[12px_12px_0_#161616]"
      >
        <div className="flex items-center justify-between px-3 pb-3 pt-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-white">
          <span className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${live ? 'animate-pulse bg-[#ff3b30] motion-reduce:animate-none' : 'bg-white/40'}`} />
            Live concert room
          </span>
          <span className="text-[#d7ff54]">Scan to enter</span>
        </div>

        {/* QR with a scanning beam */}
        <div className="relative overflow-hidden rounded-[26px] bg-[#d7ff54] p-5">
          <div className="rounded-2xl bg-white p-3">
            <QRCodeSVG value={url} size={512} fgColor="#161616" bgColor="#ffffff" level="M" className="h-auto w-full" />
          </div>
          {!still && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-x-5 top-5 h-1.5 rounded-full bg-[#ff7168] shadow-[0_0_24px_6px_rgba(255,113,104,0.7)]"
              animate={{ y: [0, 300, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          {/* Incoming reaction from the room */}
          <AnimatePresence>
            {pulse && (
              <motion.span
                key={pulse.key}
                aria-hidden
                className="pointer-events-none absolute bottom-6 right-6 text-4xl"
                initial={{ opacity: 0, y: 0, scale: 0.4 }}
                animate={{ opacity: [0, 1, 0], y: -120, scale: 1.3 }}
                transition={{ duration: 1.4, ease: 'easeOut' }}
              >
                {pulse.emoji}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Live count + who's in */}
        <div className="px-3 pb-2 pt-4 text-white">
          <div className="flex items-end justify-between gap-3">
            <div>
              <motion.strong
                key={fans.length}
                initial={{ scale: still ? 1 : 1.4, color: '#d7ff54' }}
                animate={{ scale: 1, color: '#ffffff' }}
                transition={{ duration: 0.4 }}
                className="block origin-left font-cond text-6xl font-black italic leading-[0.8] tabular-nums"
              >
                {fans.length}
              </motion.strong>
              <span className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-white/60">
                {fans.length === 1 ? 'fan' : 'fans'} in the room now
              </span>
            </div>
            <a
              href="/concert"
              className="rounded-full bg-[#d7ff54] px-4 py-2.5 text-[0.65rem] font-bold uppercase text-[#161616] transition-transform hover:-translate-y-0.5"
            >
              Join here →
            </a>
          </div>
          <ul className="mt-3 flex min-h-7 flex-wrap gap-1.5" aria-label="Fans in the room">
            <AnimatePresence initial={false}>
              {fans.slice(-6).map((f) => (
                <motion.li
                  key={f.id}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold"
                >
                  {f.device === 'mobile' ? '📱' : '💻'} {f.name}
                </motion.li>
              ))}
            </AnimatePresence>
            {fans.length === 0 && <li className="text-xs text-white/40">Be the first hologram fan in the room.</li>}
          </ul>
        </div>
      </motion.div>
    </div>
  )
}
