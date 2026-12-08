import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  FEATURED_CONCERTS,
  loadCompletedJourneySteps,
  loadCredits,
  loadResaleListings,
  loadTickets,
  markJourneyStepDone,
  saveCredits,
  saveResaleListings,
  saveTickets,
  type ConcertEvent,
  type DigitalTicket,
  type JourneyStepId,
  type ResaleListing,
  type TicketDesign,
  type TicketTier,
} from '../lib/holoState'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import JourneyBar from '../ui/JourneyBar'
import HoloTicket, { TICKET_DESIGNS } from './HoloTicket'

const TIERS: { id: TicketTier; label: string; mult: number; perks: string }[] = [
  { id: 'GA', label: 'GA Floor', mult: 1, perks: 'Live room access, reactions & dance floor' },
  { id: 'VIP', label: 'VIP Backstage', mult: 1.8, perks: 'VIP lounge chat, priority song requests & holo badge' },
  { id: 'FOUNDER', label: 'Founder Holo-Pass', mult: 2.8, perks: 'All VIP perks + collectible animated pass + 300 HC' },
]

function makeSerial(tier: TicketTier) {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `HS-${tier === 'FOUNDER' ? 'FND' : tier}-${num}`
}

/**
 * /tickets: Customizable Digital Tickets & Complete Ticketing System.
 * Buy, design, transfer, resell, and manage holographic concert passes.
 */
export default function TicketsPage() {
  const [tab, setTab] = useState<'buy' | 'mine' | 'resale' | 'designer'>('buy')
  const [tickets, setTickets] = useState<DigitalTicket[]>(() => loadTickets())
  const [resale, setResale] = useState<ResaleListing[]>(() => loadResaleListings())
  const [credits, setCredits] = useState<number>(() => loadCredits())

  // Buy / Checkout state
  const [buyStep, setBuyStep] = useState<1 | 2 | 3>(1)
  const [completedJourney, setCompletedJourney] = useState<JourneyStepId[]>(() => loadCompletedJourneySteps())
  const [justMinted, setJustMinted] = useState<DigitalTicket | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<ConcertEvent>(FEATURED_CONCERTS[0])
  const [tier, setTier] = useState<TicketTier>('VIP')
  const [design, setDesign] = useState<TicketDesign>('prism')
  const [holder, setHolder] = useState(() => localStorage.getItem('holostage:name') || 'Holo Fan')
  const [payMethod, setPayMethod] = useState<'card' | 'apple' | 'credits'>('card')
  const [cardLast4, setCardLast4] = useState('4242')
  const [toast, setToast] = useState<string | null>(null)

  // Custom Designer state
  const [customTitle, setCustomTitle] = useState('Afterhours Hologram Set')
  const [customCode, setCustomCode] = useState('HOLO01')
  const [customSeat, setCustomSeat] = useState('STAGE-07')
  const [customTier, setCustomTier] = useState<TicketTier>('FOUNDER')
  const [customDesign, setCustomDesign] = useState<TicketDesign>('acid')

  // Transfer / Resell modals
  const [transferTarget, setTransferTarget] = useState<DigitalTicket | null>(null)
  const [recipient, setRecipient] = useState('')
  const [resellTarget, setResellTarget] = useState<DigitalTicket | null>(null)
  const [resellPrice, setResellPrice] = useState('65')

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3200)
  }

  const tierInfo = TIERS.find((t) => t.id === tier)!
  const checkoutPrice = Math.round(selectedEvent.basePrice * tierInfo.mult)
  const hcPrice = checkoutPrice * 10

  function completePurchase(e: FormEvent) {
    e.preventDefault()
    if (payMethod === 'credits' && credits < hcPrice) {
      notify(`Need ${hcPrice} HC (you have ${credits} HC).`)
      return
    }
    if (payMethod === 'credits') {
      const nextCredits = credits - hcPrice + (tier === 'FOUNDER' ? 300 : 0)
      setCredits(nextCredits)
      saveCredits(nextCredits)
    } else if (tier === 'FOUNDER') {
      const nextCredits = credits + 300
      setCredits(nextCredits)
      saveCredits(nextCredits)
    }

    const created: DigitalTicket = {
      id: `tkt-${Date.now()}`,
      serial: makeSerial(tier),
      concertCode: selectedEvent.code,
      concertTitle: selectedEvent.title,
      venue: selectedEvent.venue,
      dateLabel: selectedEvent.dateLabel,
      holderName: holder.trim() || 'Holo Fan',
      tier,
      design,
      seat: `${tier}-${Math.floor(10 + Math.random() * 89)}`,
      price: checkoutPrice,
      status: 'owned',
      createdAt: new Date().toISOString(),
    }
    const next = [created, ...tickets]
    setTickets(next)
    saveTickets(next)
    setCompletedJourney(markJourneyStepDone('tickets'))
    setJustMinted(created)
    setBuyStep(1)
    setTab('mine')
    notify(`Minted ${created.serial} for ${created.concertTitle}!`)
  }

  function mintCustomDesign(e: FormEvent) {
    e.preventDefault()
    const cleanCode = customCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'HOLO01'
    const created: DigitalTicket = {
      id: `tkt-${Date.now()}`,
      serial: makeSerial(customTier),
      concertCode: cleanCode,
      concertTitle: customTitle.trim() || 'Custom Holo Pass',
      venue: 'HOLOSTAGE Venue',
      dateLabel: 'Live Access',
      holderName: holder.trim() || 'Creator',
      tier: customTier,
      design: customDesign,
      seat: customSeat.trim() || 'VIP-01',
      price: 45,
      status: 'owned',
      createdAt: new Date().toISOString(),
    }
    const next = [created, ...tickets]
    setTickets(next)
    saveTickets(next)
    setCompletedJourney(markJourneyStepDone('tickets'))
    setJustMinted(created)
    setTab('mine')
    notify(`Saved custom ticket ${created.serial} to My Tickets.`)
  }

  function submitTransfer(e: FormEvent) {
    e.preventDefault()
    if (!transferTarget || !recipient.trim()) return
    const code = `XFER-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    const next = tickets.map((t) =>
      t.id === transferTarget.id ? { ...t, status: 'transferred' as const, transferredTo: recipient.trim(), transferCode: code } : t,
    )
    setTickets(next)
    saveTickets(next)
    setTransferTarget(null)
    setRecipient('')
    notify(`Transferred to ${recipient.trim()} · Claim ${code}`)
  }

  function submitResell(e: FormEvent) {
    e.preventDefault()
    if (!resellTarget) return
    const p = Math.max(10, Math.round(Number(resellPrice) || resellTarget.price))
    const nextTickets = tickets.map((t) => (t.id === resellTarget.id ? { ...t, status: 'listed' as const, resalePrice: p } : t))
    const listing: ResaleListing = {
      id: `rs-${Date.now()}`,
      serial: resellTarget.serial,
      concertCode: resellTarget.concertCode,
      concertTitle: resellTarget.concertTitle,
      dateLabel: resellTarget.dateLabel,
      tier: resellTarget.tier,
      design: resellTarget.design,
      seat: resellTarget.seat,
      seller: resellTarget.holderName,
      price: p,
      originalPrice: resellTarget.price,
      mine: true,
    }
    const nextResale = [listing, ...resale]
    setTickets(nextTickets)
    setResale(nextResale)
    saveTickets(nextTickets)
    saveResaleListings(nextResale)
    setResellTarget(null)
    notify(`Listed ${listing.serial} for $${p} on Resale Market.`)
  }

  function buyResale(item: ResaleListing) {
    if (item.mine) {
      // Cancel listing
      const nextResale = resale.filter((r) => r.id !== item.id)
      const nextTickets = tickets.map((t) => (t.serial === item.serial ? { ...t, status: 'owned' as const, resalePrice: undefined } : t))
      setResale(nextResale)
      setTickets(nextTickets)
      saveResaleListings(nextResale)
      saveTickets(nextTickets)
      notify(`Cancelled resale listing for ${item.serial}.`)
      return
    }
    const acquired: DigitalTicket = {
      id: `tkt-${Date.now()}`,
      serial: item.serial,
      concertCode: item.concertCode,
      concertTitle: item.concertTitle,
      venue: 'Verified Resale',
      dateLabel: item.dateLabel,
      holderName: holder.trim() || 'Holo Fan',
      tier: item.tier,
      design: item.design,
      seat: item.seat,
      price: item.price,
      status: 'owned',
      createdAt: new Date().toISOString(),
    }
    const nextTickets = [acquired, ...tickets]
    const nextResale = resale.filter((r) => r.id !== item.id)
    setTickets(nextTickets)
    setResale(nextResale)
    saveTickets(nextTickets)
    saveResaleListings(nextResale)
    setTab('mine')
    notify(`Purchased verified resale ticket ${item.serial}!`)
  }

  return (
    <main className="relative isolate min-h-dvh overflow-x-hidden px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] font-dm text-[#161616] sm:px-6">
      <LiquidField />
      <div aria-hidden className="rv-grain" />

      <header className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo />
          HOLOSTAGE
        </a>
        <div className="flex flex-wrap items-center gap-2 text-[0.65rem] font-bold uppercase">
          <span className="rounded-full border-2 border-[#161616] bg-white/80 px-3.5 py-2">⚡ {credits} HC</span>
          <a href="/marketplace" className="rounded-full border-2 border-[#161616] bg-white/70 px-3.5 py-2 hover:bg-white">
            Marketplace
          </a>
          <a href="/studio" className="rounded-full border-2 border-[#161616] bg-white/70 px-3.5 py-2 hover:bg-white">
            AI Studio
          </a>
          <a href="/concert" className="rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]">
            Join Room →
          </a>
        </div>
      </header>

      <JourneyBar current="tickets" completed={completedJourney} hint="Step 02 · Mint your holographic QR pass" />

      <section className="relative z-10 mx-auto mt-6 max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em]">Ticketing &amp; Holo-Passes</p>
            <h1 className="rv-head mt-2 text-[clamp(3rem,10vw,5.5rem)] italic leading-[0.82]">
              Digital <span className="rv-outline">Tickets</span>
            </h1>
          </div>
          <div className="flex flex-wrap gap-1 rounded-full border-2 border-[#161616] bg-white/70 p-1 text-[0.65rem] font-bold uppercase backdrop-blur">
            {(
              [
                ['buy', 'Buy Tickets'],
                ['mine', `My Tickets (${tickets.length})`],
                ['resale', `Resale (${resale.length})`],
                ['designer', 'Ticket Designer'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`cursor-pointer rounded-full px-4 py-2 transition-colors ${tab === k ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Buy Tickets Tab (3-Step Wizard) */}
        {tab === 'buy' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-5 shadow-[8px_8px_0_#161616] backdrop-blur sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#161616]/15 pb-4">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      [1, '1. Select Show'],
                      [2, '2. Tier & Foil'],
                      [3, '3. Checkout'],
                    ] as const
                  ).map(([n, label]) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setBuyStep(n)}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 text-[0.62rem] font-bold uppercase transition-colors ${
                        buyStep === n ? 'bg-[#161616] text-[#d7ff54]' : n < buyStep ? 'bg-[#d7ff54] text-[#161616]' : 'bg-white'
                      }`}
                    >
                      {n < buyStep ? `✓ ${label}` : label}
                    </button>
                  ))}
                </div>
                <span className="text-[0.6rem] font-bold uppercase tracking-wider opacity-60">Step {buyStep} of 3</span>
              </div>

              {buyStep === 1 && (
                <div className="mt-5">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Step 1 · Which concert are you attending?</p>
                  <div className="mt-3 grid gap-2.5">
                    {FEATURED_CONCERTS.map((ev) => {
                      const active = ev.code === selectedEvent.code
                      return (
                        <button
                          key={ev.code}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-[#161616] p-3.5 text-left transition-transform ${active ? 'bg-[#d7ff54] -translate-y-0.5 shadow-[4px_4px_0_#161616]' : 'bg-white/80 hover:bg-white'}`}
                        >
                          <div>
                            <p className="font-cond text-2xl font-black uppercase italic leading-none">{ev.title}</p>
                            <p className="mt-1 text-xs font-semibold opacity-75">
                              {ev.artist} · {ev.venue} · {ev.dateLabel}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-cond text-2xl font-black italic">${ev.basePrice}</span>
                            <span className="block text-[0.55rem] font-bold uppercase tracking-wider opacity-60">Code {ev.code}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setBuyStep(2)}
                      className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2.5 text-[0.68rem] font-bold uppercase text-[#d7ff54] transition-transform hover:-translate-y-0.5"
                    >
                      Next: Customize Tier &amp; Foil →
                    </button>
                  </div>
                </div>
              )}

              {buyStep === 2 && (
                <div className="mt-5">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Step 2 · Pick your VIP Tier, Foil &amp; Name</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {TIERS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTier(t.id)}
                        className={`cursor-pointer rounded-2xl border-2 border-[#161616] p-3 text-left ${tier === t.id ? 'bg-[#161616] text-white' : 'bg-white/80 hover:bg-white'}`}
                      >
                        <p className="font-cond text-lg font-black uppercase italic leading-none">{t.label}</p>
                        <p className="mt-1 text-xs font-bold text-[#ff7168]">${Math.round(selectedEvent.basePrice * t.mult)}</p>
                        <p className="mt-1 text-[0.65rem] leading-snug opacity-75">{t.perks}</p>
                      </button>
                    ))}
                  </div>

                  <p className="mt-4 text-[0.62rem] font-bold uppercase tracking-[0.14em]">Holographic Foil Style</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {(Object.keys(TICKET_DESIGNS) as TicketDesign[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDesign(d)}
                        className={`cursor-pointer rounded-full border-2 border-[#161616] px-3.5 py-1.5 text-[0.65rem] font-bold uppercase ${design === d ? 'bg-[#d7ff54]' : 'bg-white/80'}`}
                      >
                        {TICKET_DESIGNS[d].label}
                      </button>
                    ))}
                  </div>

                  <label className="mt-4 block text-[0.62rem] font-bold uppercase tracking-[0.14em]">
                    Pass Holder Name
                    <input
                      value={holder}
                      maxLength={24}
                      onChange={(e) => setHolder(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
                    />
                  </label>

                  <div className="mt-5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setBuyStep(1)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2.5 text-[0.65rem] font-bold uppercase"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyStep(3)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2.5 text-[0.68rem] font-bold uppercase text-[#d7ff54]"
                    >
                      Next: Review &amp; Mint →
                    </button>
                  </div>
                </div>
              )}

              {buyStep === 3 && (
                <form onSubmit={completePurchase} className="mt-5">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Step 3 · Encrypted HoloPay Checkout (Demo)</p>
                  <div className="mt-3 rounded-2xl border-2 border-[#161616] bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-cond text-2xl font-black uppercase italic leading-none">{selectedEvent.title}</p>
                        <p className="mt-1 text-xs font-semibold opacity-70">
                          {tierInfo.label} · {TICKET_DESIGNS[design].label} · {holder || 'Holo Fan'}
                        </p>
                      </div>
                      <p className="font-cond text-3xl font-black italic">${checkoutPrice}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-[0.65rem] font-bold uppercase">
                    {(
                      [
                        ['card', '💳 Card'],
                        ['apple', ' Pay'],
                        ['credits', `⚡ ${hcPrice} HC`],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPayMethod(m)}
                        className={`cursor-pointer rounded-full border-2 border-[#161616] py-2.5 ${payMethod === m ? 'bg-[#161616] text-white' : 'bg-white'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {payMethod === 'card' && (
                    <input
                      required
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      placeholder="Card ending in (e.g. 4242)"
                      className="mt-3 h-11 w-full rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
                    />
                  )}

                  <div className="mt-5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setBuyStep(2)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2.5 text-[0.65rem] font-bold uppercase"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#161616] bg-[#d7ff54] px-6 py-2.5 text-[0.7rem] font-bold uppercase shadow-[4px_4px_0_#161616]"
                    >
                      Confirm &amp; Mint Holo-Ticket →
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-[28px] border-2 border-[#161616] bg-[#161616] p-5 text-white shadow-[8px_8px_0_#d7ff54]">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#d7ff54]">Live 3D Holographic Preview (Hover to tilt)</p>
                <div className="mt-4">
                  <HoloTicket
                    ticket={{
                      serial: 'HS-PREVIEW',
                      concertCode: selectedEvent.code,
                      concertTitle: selectedEvent.title,
                      venue: selectedEvent.venue,
                      dateLabel: selectedEvent.dateLabel,
                      holderName: holder || 'Holo Fan',
                      tier,
                      design,
                      seat: `${tier}-VIP`,
                      status: 'owned',
                    }}
                  />
                </div>
              </div>
              <div className="border-t border-white/15 pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="opacity-70">Total ({tierInfo.label})</span>
                  <span className="font-cond text-3xl font-black italic text-[#d7ff54]">
                    ${checkoutPrice} <span className="text-xs font-bold text-white/60">or {hcPrice} HC</span>
                  </span>
                </div>
                {buyStep < 3 && (
                  <button
                    type="button"
                    onClick={() => setBuyStep((s) => (s === 1 ? 2 : 3))}
                    className="mt-4 flex h-13 w-full cursor-pointer items-center justify-between rounded-full bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.72rem] font-bold uppercase text-[#161616] transition-transform hover:-translate-y-0.5"
                  >
                    {buyStep === 1 ? 'Continue to Step 2: Tier & Foil' : 'Continue to Step 3: Checkout'}
                    <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
                      <Arrow className="w-5" />
                    </i>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* My Tickets Tab */}
        {tab === 'mine' && (
          <div className="mt-8 space-y-6">
            {justMinted && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border-2 border-[#161616] bg-[#d7ff54] p-5 shadow-[6px_6px_0_#161616]">
                <div>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">✓ Step 02 Complete · Pass Ready</p>
                  <p className="font-cond text-3xl font-black uppercase italic leading-none">
                    {justMinted.serial} Minted!
                  </p>
                  <p className="mt-1 text-xs font-semibold">
                    Next up: grab bonus avatar gear in the Market or step straight into the live concert room.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href="/marketplace" className="rounded-full border-2 border-[#161616] bg-white px-4 py-2.5 text-[0.65rem] font-bold uppercase">
                    Step 03: Gear Market
                  </a>
                  <a href={`/c/${justMinted.concertCode}`} className="rounded-full bg-[#161616] px-5 py-2.5 text-[0.65rem] font-bold uppercase text-[#d7ff54]">
                    Step 04: Enter {justMinted.concertCode} →
                  </a>
                </div>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
            {tickets.map((t) => (
              <div key={t.id} className="flex flex-col gap-3 rounded-[28px] border-2 border-[#161616] bg-white/60 p-4 backdrop-blur">
                <HoloTicket ticket={t} />
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[0.65rem] font-bold uppercase">
                  <a
                    href={`/c/${t.concertCode}`}
                    className="rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]"
                  >
                    Enter Concert Room →
                  </a>
                  {t.status === 'owned' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setTransferTarget(t)}
                        className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-3.5 py-1.5 hover:bg-[#d7ff54]"
                      >
                        Transfer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResellTarget(t)
                          setResellPrice(String(Math.round(t.price * 1.15)))
                        }}
                        className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-3.5 py-1.5 hover:bg-[#9aece6]"
                      >
                        Resell
                      </button>
                    </>
                  )}
                  {t.transferCode && <span className="ml-auto font-mono text-xs">Claim: {t.transferCode}</span>}
                </div>
              </div>
            ))}
            {tickets.length === 0 && (
              <p className="rounded-3xl border-2 border-[#161616] bg-white/80 p-6 font-semibold">No tickets yet. Grab one from Buy Tickets or Ticket Designer.</p>
            )}
            </div>
          </div>
        )}

        {/* Resale Market Tab */}
        {tab === 'resale' && (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {resale.map((r) => (
              <div key={r.id} className="flex flex-col gap-3 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-4 shadow-[8px_8px_0_#161616]">
                <HoloTicket
                  compact
                  ticket={{
                    serial: r.serial,
                    concertCode: r.concertCode,
                    concertTitle: r.concertTitle,
                    venue: `Seller: ${r.seller}`,
                    dateLabel: r.dateLabel,
                    holderName: 'Verified Resale',
                    tier: r.tier,
                    design: r.design,
                    seat: r.seat,
                    status: 'owned',
                  }}
                />
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="font-cond text-3xl font-black italic">${r.price}</span>
                    <span className="ml-2 text-xs line-through opacity-50">${r.originalPrice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => buyResale(r)}
                    className={`cursor-pointer rounded-full border-2 border-[#161616] px-5 py-2 text-[0.68rem] font-bold uppercase ${r.mine ? 'bg-[#ff7168]' : 'bg-[#d7ff54]'}`}
                  >
                    {r.mine ? 'Cancel Listing' : 'Buy Verified Pass'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Ticket Designer Tab */}
        {tab === 'designer' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <form onSubmit={mintCustomDesign} className="grid gap-3 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-6 shadow-[8px_8px_0_#161616]">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]">Custom Collectible Pass Studio</p>
              <input
                required
                maxLength={48}
                placeholder="Concert or Event Title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  maxLength={6}
                  placeholder="Room Code (e.g. HOLO01)"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                  className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold uppercase outline-none"
                />
                <input
                  maxLength={14}
                  placeholder="Seat / Section"
                  value={customSeat}
                  onChange={(e) => setCustomSeat(e.target.value)}
                  className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold uppercase outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {TIERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCustomTier(t.id)}
                    className={`cursor-pointer rounded-full border-2 border-[#161616] px-3.5 py-1.5 text-[0.65rem] font-bold uppercase ${customTier === t.id ? 'bg-[#161616] text-white' : 'bg-white'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(TICKET_DESIGNS) as TicketDesign[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDesign(d)}
                    className={`cursor-pointer rounded-full border-2 border-[#161616] px-3.5 py-1.5 text-[0.65rem] font-bold uppercase ${customDesign === d ? 'bg-[#d7ff54]' : 'bg-white'}`}
                  >
                    {TICKET_DESIGNS[d].label}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="mt-2 h-12 cursor-pointer rounded-full border-2 border-[#161616] bg-[#d7ff54] text-[0.72rem] font-bold uppercase shadow-[4px_4px_0_#161616]"
              >
                Mint Collectible Ticket to Wallet
              </button>
            </form>

            <div className="rounded-[28px] border-2 border-[#161616] bg-[#161616] p-6">
              <p className="mb-4 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#d7ff54]">Hover to tilt holographic foil</p>
              <HoloTicket
                ticket={{
                  serial: 'HS-CUSTOM-01',
                  concertCode: customCode || 'HOLO01',
                  concertTitle: customTitle || 'Custom Holo Pass',
                  venue: 'HOLOSTAGE Venue',
                  dateLabel: 'Live Access',
                  holderName: holder || 'Creator',
                  tier: customTier,
                  design: customDesign,
                  seat: customSeat || 'VIP-01',
                  status: 'owned',
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Transfer Modal */}
      <AnimatePresence>
        {transferTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTransferTarget(null)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur"
          >
            <form onClick={(e) => e.stopPropagation()} onSubmit={submitTransfer} className="w-full max-w-sm rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-6 shadow-[10px_10px_0_#9aece6]">
              <h2 className="rv-head text-3xl italic">Transfer Ticket</h2>
              <p className="mt-1 text-xs opacity-70">{transferTarget.serial} · {transferTarget.concertTitle}</p>
              <input
                required
                placeholder="Friend's handle or email"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="mt-4 h-11 w-full rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
              />
              <div className="mt-4 flex gap-2">
                <button type="submit" className="h-10 flex-1 cursor-pointer rounded-full bg-[#161616] text-[0.7rem] font-bold uppercase text-white">
                  Send Pass
                </button>
                <button type="button" onClick={() => setTransferTarget(null)} className="h-10 cursor-pointer rounded-full border-2 border-[#161616] px-4 text-[0.7rem] font-bold uppercase">
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resell Modal */}
      <AnimatePresence>
        {resellTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResellTarget(null)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur"
          >
            <form onClick={(e) => e.stopPropagation()} onSubmit={submitResell} className="w-full max-w-sm rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-6 shadow-[10px_10px_0_#d7ff54]">
              <h2 className="rv-head text-3xl italic">List for Resale</h2>
              <p className="mt-1 text-xs opacity-70">{resellTarget.serial} · Original ${resellTarget.price}</p>
              <input
                required
                type="number"
                min={10}
                max={500}
                value={resellPrice}
                onChange={(e) => setResellPrice(e.target.value)}
                className="mt-4 h-11 w-full rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
              />
              <div className="mt-4 flex gap-2">
                <button type="submit" className="h-10 flex-1 cursor-pointer rounded-full bg-[#161616] text-[0.7rem] font-bold uppercase text-white">
                  Publish Listing
                </button>
                <button type="button" onClick={() => setResellTarget(null)} className="h-10 cursor-pointer rounded-full border-2 border-[#161616] px-4 text-[0.7rem] font-bold uppercase">
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border-2 border-[#161616] bg-[#d7ff54] px-5 py-2.5 text-xs font-bold uppercase shadow-[4px_4px_0_#161616]">
          {toast}
        </div>
      )}
    </main>
  )
}
