import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'

export type ChatMessage = {
  id: string
  from: string
  fromName: string
  channel: string
  to?: string | null
  text: string
  ts: number
}

export type CommsFan = {
  id: string
  name: string
  host?: boolean
}

/**
 * Real-time Text Chat (Main Floor, Private Rooms, Direct Messages) +
 * Proximity Voice Chat (WebRTC audio with spatial gain/panning based on crowd position).
 */
export default function CommsDrawer({
  fans,
  you,
  messages,
  initialDmTarget,
  onSendChat,
  onSendRtc,
  rtcSignal,
  onClose,
  top,
  bottom,
}: {
  fans: CommsFan[]
  you: string | null
  messages: ChatMessage[]
  initialDmTarget: CommsFan | null
  onSendChat: (channel: string, text: string, to?: string | null) => void
  onSendRtc: (to: string, signal: unknown) => void
  rtcSignal: { from: string; fromName: string; signal: unknown } | null
  onClose: () => void
  top: number
  bottom: number
}) {
  const [mode, setMode] = useState<'chat' | 'voice'>('chat')
  const [channel, setChannel] = useState(initialDmTarget ? `dm:${initialDmTarget.id}` : 'floor')
  const [customRoom, setCustomRoom] = useState('')
  const [dmTarget, setDmTarget] = useState<CommsFan | null>(initialDmTarget)
  const [draft, setDraft] = useState('')

  // Voice chat state
  const [voiceActive, setVoiceActive] = useState(false)
  const [muted, setMuted] = useState(false)
  const [voiceRange, setVoiceRange] = useState(5)
  const localStream = useRef<MediaStream | null>(null)
  const peers = useRef<Map<string, RTCPeerConnection>>(new Map())
  const audioCtx = useRef<AudioContext | null>(null)
  const remoteNodes = useRef<Map<string, { gain: GainNode; panner: StereoPannerNode; audio: HTMLAudioElement }>>(new Map())

  const myIdx = Math.max(0, fans.findIndex((f) => f.id === you))

  useEffect(() => {
    if (initialDmTarget) {
      setDmTarget(initialDmTarget)
      setChannel(`dm:${initialDmTarget.id}`)
      setMode('chat')
    }
  }, [initialDmTarget])

  // Spatial proximity gain calculation
  const proximityFor = (fanId: string) => {
    const idx = fans.findIndex((f) => f.id === fanId)
    if (idx === -1 || myIdx === -1) return { dist: 0, gain: 1, pan: 0 }
    const dist = Math.abs(idx - myIdx)
    const gain = dist <= voiceRange ? Math.max(0.15, 1 - dist / (voiceRange + 1)) : 0
    const pan = Math.max(-0.85, Math.min(0.85, (idx - myIdx) * 0.22))
    return { dist, gain, pan }
  }

  // Update spatial gain/pan whenever crowd or voiceRange changes
  useEffect(() => {
    remoteNodes.current.forEach((node, peerId) => {
      const { gain, pan } = proximityFor(peerId)
      node.gain.gain.value = gain
      node.panner.pan.value = pan
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fans, voiceRange, myIdx])

  const getOrCreatePeer = (peerId: string) => {
    let pc = peers.current.get(peerId)
    if (pc) return pc
    pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    if (localStream.current) {
      localStream.current.getTracks().forEach((t) => pc!.addTrack(t, localStream.current!))
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) onSendRtc(peerId, { kind: 'ice', candidate: e.candidate })
    }
    pc.ontrack = (e) => {
      const stream = e.streams[0]
      if (!stream) return
      const audio = new Audio()
      audio.srcObject = stream
      audio.autoplay = true
      if (!audioCtx.current) audioCtx.current = new AudioContext()
      const ctx = audioCtx.current
      const src = ctx.createMediaStreamSource(stream)
      const gain = ctx.createGain()
      const panner = ctx.createStereoPanner()
      const prox = proximityFor(peerId)
      gain.gain.value = prox.gain
      panner.pan.value = prox.pan
      src.connect(gain).connect(panner).connect(ctx.destination)
      remoteNodes.current.set(peerId, { gain, panner, audio })
    }
    peers.current.set(peerId, pc)
    return pc
  }

  // Handle incoming WebRTC signals
  useEffect(() => {
    if (!rtcSignal || !voiceActive) return
    const { from, signal } = rtcSignal
    const sig = signal as { kind: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
    const pc = getOrCreatePeer(from)
    if (sig.kind === 'offer' && sig.sdp) {
      pc.setRemoteDescription(sig.sdp)
        .then(() => pc.createAnswer())
        .then((ans) => pc.setLocalDescription(ans).then(() => onSendRtc(from, { kind: 'answer', sdp: ans })))
        .catch(() => {})
    } else if (sig.kind === 'answer' && sig.sdp) {
      pc.setRemoteDescription(sig.sdp).catch(() => {})
    } else if (sig.kind === 'ice' && sig.candidate) {
      pc.addIceCandidate(sig.candidate).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rtcSignal, voiceActive])

  async function toggleVoice() {
    if (voiceActive) {
      localStream.current?.getTracks().forEach((t) => t.stop())
      localStream.current = null
      peers.current.forEach((p) => p.close())
      peers.current.clear()
      remoteNodes.current.clear()
      setVoiceActive(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      localStream.current = stream
      setVoiceActive(true)
      setMuted(false)
      // Initiate offers to nearby peers
      for (const f of fans) {
        if (f.id === you) continue
        const pc = getOrCreatePeer(f.id)
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        onSendRtc(f.id, { kind: 'offer', sdp: offer })
      }
    } catch {
      // Fallback: let user stay in listen/spatial preview mode even without mic hardware
      setVoiceActive(true)
      setMuted(true)
    }
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    localStream.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next
    })
  }

  useEffect(() => {
    const peerMap = peers.current
    return () => {
      localStream.current?.getTracks().forEach((t) => t.stop())
      peerMap.forEach((p) => p.close())
      audioCtx.current?.close()
    }
  }, [])

  function send(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    if (dmTarget && channel === `dm:${dmTarget.id}`) {
      onSendChat('dm', draft.trim(), dmTarget.id)
    } else {
      onSendChat(channel, draft.trim(), null)
    }
    setDraft('')
  }

  const visibleMessages = messages.filter((m) => {
    if (dmTarget && channel === `dm:${dmTarget.id}`) {
      return (m.from === you && m.to === dmTarget.id) || (m.from === dmTarget.id && m.to === you)
    }
    return !m.to && m.channel === channel
  })

  const rooms = ['floor', 'vip-lounge', 'backstage']
  if (customRoom && !rooms.includes(customRoom)) rooms.push(customRoom)

  return (
    <motion.aside
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      style={{ top: top + 8, bottom: bottom + 8 }}
      className="fixed inset-x-3 z-40 flex flex-col overflow-hidden rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb] text-[#161616] shadow-[8px_8px_0_#9aece6] sm:inset-x-auto sm:left-4 sm:w-[360px]"
    >
      <div className="flex items-center justify-between border-b-2 border-[#161616] px-4 py-3">
        <p className="font-cond text-2xl font-black uppercase italic leading-none">💬 Comms &amp; Voice</p>
        <button type="button" onClick={onClose} aria-label="Close comms" className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-black/10">
          ✕
        </button>
      </div>

      <div className="flex gap-1 border-b-2 border-[#161616] p-2 text-[0.62rem] font-bold uppercase">
        <button type="button" onClick={() => setMode('chat')} className={`flex-1 cursor-pointer rounded-full py-2 ${mode === 'chat' ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}>
          Text &amp; Private Rooms
        </button>
        <button type="button" onClick={() => setMode('voice')} className={`flex-1 cursor-pointer rounded-full py-2 ${mode === 'voice' ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}>
          🎙️ Proximity Voice
        </button>
      </div>

      {mode === 'chat' ? (
        <>
          <div className="flex flex-wrap items-center gap-1 border-b-2 border-[#161616] px-3 py-2 text-[0.6rem] font-bold uppercase">
            {rooms.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setDmTarget(null)
                  setChannel(r)
                }}
                className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${channel === r ? 'bg-[#d7ff54]' : 'bg-white'}`}
              >
                #{r}
              </button>
            ))}
            {dmTarget && (
              <button type="button" onClick={() => setChannel(`dm:${dmTarget.id}`)} className={`cursor-pointer rounded-full border border-[#161616] px-2.5 py-1 ${channel === `dm:${dmTarget.id}` ? 'bg-[#ff7168]' : 'bg-white'}`}>
                DM: {dmTarget.name}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 border-b border-black/15 px-3 py-1.5">
            <input
              placeholder="Join/create #private-room"
              value={customRoom}
              onChange={(e) => setCustomRoom(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16))}
              className="h-7 min-w-0 flex-1 rounded-full border border-[#161616] bg-white px-3 text-xs font-semibold outline-none"
            />
            {customRoom && (
              <button
                type="button"
                onClick={() => {
                  setDmTarget(null)
                  setChannel(customRoom)
                }}
                className="cursor-pointer rounded-full bg-[#161616] px-2.5 py-1 text-[0.58rem] font-bold uppercase text-white"
              >
                Join
              </button>
            )}
          </div>

          {/* Quick DM picker */}
          {fans.filter((f) => f.id !== you).length > 0 && (
            <div className="flex items-center gap-1 overflow-x-auto border-b border-black/10 px-3 py-1.5 text-[0.58rem] font-bold uppercase">
              <span className="shrink-0 opacity-60">DM:</span>
              {fans
                .filter((f) => f.id !== you)
                .map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setDmTarget(f)
                      setChannel(`dm:${f.id}`)
                    }}
                    className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 ${dmTarget?.id === f.id ? 'bg-[#ff7168] text-[#161616]' : 'bg-black/10 hover:bg-black/20'}`}
                  >
                    {f.name}
                  </button>
                ))}
            </div>
          )}

          <ul className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {visibleMessages.map((m) => {
              const mine = m.from === you
              return (
                <li key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <span className="text-[0.58rem] font-bold uppercase opacity-55">{mine ? 'You' : m.fromName}</span>
                  <p className={`mt-0.5 max-w-[85%] rounded-2xl border border-[#161616] px-3 py-1.5 text-xs font-semibold ${mine ? 'bg-[#d7ff54]' : 'bg-white'}`}>
                    {m.text}
                  </p>
                </li>
              )
            })}
            {visibleMessages.length === 0 && (
              <li className="p-3 text-center text-xs text-black/55">
                {dmTarget ? `Start a private message with ${dmTarget.name}.` : `No messages in #${channel} yet. Say hi to the crowd!`}
              </li>
            )}
          </ul>

          <form onSubmit={send} className="flex gap-2 border-t-2 border-[#161616] p-3">
            <input
              maxLength={240}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={dmTarget ? `Message ${dmTarget.name}…` : `Message #${channel}…`}
              className="h-10 min-w-0 flex-1 rounded-full border-2 border-[#161616] bg-white px-4 text-xs font-semibold outline-none"
            />
            <button type="submit" disabled={!draft.trim()} className="cursor-pointer rounded-full bg-[#161616] px-4 text-[0.65rem] font-bold uppercase text-white disabled:opacity-40">
              Send
            </button>
          </form>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          <div className="rounded-2xl border-2 border-[#161616] bg-white p-4">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Spatial WebRTC Audio</p>
            <p className="mt-1 text-xs text-black/70">
              Volume &amp; stereo panning automatically adjust based on how close attendees are to you in the concert crowd.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={toggleVoice}
                className={`flex-1 cursor-pointer rounded-full border-2 border-[#161616] py-2 text-[0.65rem] font-bold uppercase ${voiceActive ? 'bg-[#ff7168]' : 'bg-[#d7ff54]'}`}
              >
                {voiceActive ? 'Leave Voice' : 'Join Proximity Voice'}
              </button>
              {voiceActive && (
                <button
                  type="button"
                  onClick={toggleMute}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2 text-[0.65rem] font-bold uppercase"
                >
                  {muted ? '🔇 Muted' : '🎤 Live'}
                </button>
              )}
            </div>
          </div>

          <label className="grid gap-1 rounded-2xl border-2 border-[#161616] bg-white p-3 text-xs font-bold uppercase">
            Proximity Hearing Radius: {voiceRange} seats
            <input type="range" min={1} max={12} value={voiceRange} onChange={(e) => setVoiceRange(Number(e.target.value))} className="accent-[#161616]" />
          </label>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] opacity-65">Nearby Crowd Spatial Map</p>
            {fans.map((f) => {
              const { dist, gain } = proximityFor(f.id)
              const inRange = f.id === you || gain > 0
              return (
                <div key={f.id} className="flex items-center justify-between rounded-xl border border-[#161616]/25 bg-white/80 px-3 py-2 text-xs">
                  <span className="font-bold">
                    {f.id === you ? `${f.name} (You)` : f.name}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[0.58rem] font-bold uppercase ${inRange ? 'bg-[#d7ff54]' : 'bg-black/10 opacity-60'}`}>
                    {f.id === you ? 'Center' : inRange ? `${Math.round(gain * 100)}% vol · ${dist} away` : 'Out of range'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </motion.aside>
  )
}
