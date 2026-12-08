import { useState, type MouseEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { roomUrl } from '../lib/urls'
import type { DigitalTicket, TicketDesign, TicketTier } from '../lib/holoState'

const DESIGN_STYLES: Record<TicketDesign, { bg: string; fg: string; accent: string; label: string }> = {
  prism: {
    bg: 'linear-gradient(135deg, #9aece6 0%, #c6adff 48%, #ff7168 100%)',
    fg: '#161616',
    accent: '#d7ff54',
    label: 'Liquid Prism',
  },
  acid: {
    bg: 'linear-gradient(135deg, #d7ff54 0%, #9aece6 55%, #161616 100%)',
    fg: '#161616',
    accent: '#ffffff',
    label: 'Acid Chrome',
  },
  coral: {
    bg: 'linear-gradient(135deg, #ff7168 0%, #ffd36e 52%, #ff4fd8 100%)',
    fg: '#161616',
    accent: '#161616',
    label: 'Coral Flare',
  },
  obsidian: {
    bg: 'linear-gradient(135deg, #161616 0%, #2a1f4a 52%, #0d2b30 100%)',
    fg: '#ffffff',
    accent: '#d7ff54',
    label: 'Obsidian Holo',
  },
}

const TIER_BADGE: Record<TicketTier, { label: string; bg: string; fg: string }> = {
  GA: { label: 'GA FLOOR', bg: '#ffffff', fg: '#161616' },
  VIP: { label: 'VIP BACKSTAGE', bg: '#d7ff54', fg: '#161616' },
  FOUNDER: { label: 'FOUNDER HOLO-PASS', bg: '#ff7168', fg: '#161616' },
}

export const TICKET_DESIGNS = DESIGN_STYLES

/**
 * Animated holographic 3D-tilt collectible digital ticket with unique QR code and VIP tier badge.
 */
export default function HoloTicket({
  ticket,
  compact = false,
}: {
  ticket: Pick<DigitalTicket, 'serial' | 'concertCode' | 'concertTitle' | 'venue' | 'dateLabel' | 'holderName' | 'tier' | 'design' | 'seat' | 'status'>
  compact?: boolean
}) {
  const still = useReducedMotion() ?? false
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })
  const style = DESIGN_STYLES[ticket.design] ?? DESIGN_STYLES.prism
  const tier = TIER_BADGE[ticket.tier] ?? TIER_BADGE.GA
  const qrValue = `${roomUrl(ticket.concertCode)}?ticket=${encodeURIComponent(ticket.serial)}`

  function onMove(e: MouseEvent<HTMLDivElement>) {
    if (still) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 16,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    })
  }

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
      animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      style={{
        background: style.bg,
        color: style.fg,
        transformPerspective: 900,
      }}
      className={`relative overflow-hidden rounded-[26px] border-2 border-[#161616] shadow-[8px_8px_0_#161616] ${compact ? 'p-4' : 'p-5'}`}
    >
      {/* Animated holographic foil sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-45 mix-blend-overlay transition-opacity"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.9), transparent 55%)`,
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <span
            className="inline-block rounded-full border border-[#161616] px-2.5 py-0.5 text-[0.58rem] font-black uppercase tracking-[0.12em]"
            style={{ background: tier.bg, color: tier.fg }}
          >
            {tier.label}
          </span>
          <p className="mt-2 text-[0.62rem] font-bold uppercase tracking-[0.14em] opacity-75">
            {ticket.venue} · {ticket.dateLabel}
          </p>
          <h3 className={`rv-head mt-1 italic leading-[0.88] ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
            {ticket.concertTitle}
          </h3>
        </div>
        <div className="shrink-0 rounded-2xl border-2 border-[#161616] bg-white p-1.5 shadow-[3px_3px_0_#161616]">
          <QRCodeSVG value={qrValue} size={compact ? 58 : 74} fgColor="#161616" />
        </div>
      </div>

      <div className="relative z-10 my-4 border-t-2 border-dashed border-current/30" />

      <div className="relative z-10 grid grid-cols-3 gap-2 text-[0.62rem] font-bold uppercase tracking-[0.1em]">
        <div>
          <span className="block opacity-60">Holder</span>
          <span className="block truncate text-xs font-black">{ticket.holderName}</span>
        </div>
        <div>
          <span className="block opacity-60">Room / Seat</span>
          <span className="block truncate text-xs font-black">
            {ticket.concertCode} · {ticket.seat}
          </span>
        </div>
        <div className="text-right">
          <span className="block opacity-60">Serial</span>
          <span className="block truncate font-mono text-xs font-black">{ticket.serial}</span>
        </div>
      </div>

      {ticket.status !== 'owned' && (
        <div className="relative z-10 mt-3 rounded-full bg-[#161616] px-3 py-1 text-center text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#d7ff54]">
          {ticket.status === 'listed' ? 'Listed on Resale Market' : 'Transferred'}
        </div>
      )}
    </motion.div>
  )
}
