import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  MARKET_CATALOG,
  loadCompletedJourneySteps,
  loadCredits,
  loadCustomMarketItems,
  loadOwnedItemIds,
  loadUnlocked,
  markJourneyStepDone,
  saveCredits,
  saveCustomMarketItems,
  saveOwnedItemIds,
  saveUnlocked,
  type JourneyStepId,
  type MarketCategory,
  type MarketItem,
} from '../lib/holoState'
import { LiquidField, WaveLogo } from '../ui/brand'
import JourneyBar from '../ui/JourneyBar'

const CATEGORIES: { id: 'all' | MarketCategory; label: string }[] = [
  { id: 'all', label: 'All Drops' },
  { id: 'outfit', label: 'Outfits' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'dance', label: 'Dance Moves' },
  { id: 'merch', label: 'Concert Merch' },
  { id: 'collectible', label: 'Collectibles' },
]

/**
 * /marketplace: Virtual Marketplace to buy and sell avatar outfits, accessories,
 * dance animations, concert merchandise, and collectibles.
 */
export default function MarketplacePage() {
  const still = useReducedMotion() ?? false
  const [cat, setCat] = useState<'all' | MarketCategory>('all')
  const [credits, setCredits] = useState<number>(() => loadCredits())
  const [ownedIds, setOwnedIds] = useState<string[]>(() => loadOwnedItemIds())
  const [unlocked, setUnlocked] = useState<string[]>(() => loadUnlocked())
  const [customItems, setCustomItems] = useState<MarketItem[]>(() => loadCustomMarketItems())
  const [completedJourney, setCompletedJourney] = useState<JourneyStepId[]>(() => loadCompletedJourneySteps())
  const [sellOpen, setSellOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // Sell form
  const [name, setName] = useState('')
  const [category, setCategory] = useState<MarketCategory>('collectible')
  const [price, setPrice] = useState('240')
  const [description, setDescription] = useState('')
  const [accent, setAccent] = useState('#d7ff54')

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const allItems = [...customItems, ...MARKET_CATALOG]
  const visible = cat === 'all' ? allItems : allItems.filter((i) => i.category === cat)

  function buy(item: MarketItem) {
    if (ownedIds.includes(item.id)) return
    if (credits < item.price) {
      notify(`Need ${item.price} HC (you have ${credits} HC). Tap +500 HC to top up!`)
      return
    }
    const nextCredits = credits - item.price
    const nextOwned = [...ownedIds, item.id]
    setCredits(nextCredits)
    setOwnedIds(nextOwned)
    saveCredits(nextCredits)
    saveOwnedItemIds(nextOwned)

    if (item.unlockKey) {
      const nextUnlocked = [...unlocked, item.unlockKey]
      setUnlocked(nextUnlocked)
      saveUnlocked(nextUnlocked)
    }
    setCompletedJourney(markJourneyStepDone('market'))
    notify(`Unlocked "${item.name}"! Equip in Avatar Studio or join the show.`)
  }

  function sellOwnItem(item: MarketItem) {
    // Allow selling an owned item back to the market for 85% value or removing a custom listing
    if (item.sellerOwned) {
      const nextCustom = customItems.filter((c) => c.id !== item.id)
      setCustomItems(nextCustom)
      saveCustomMarketItems(nextCustom)
      notify(`Removed "${item.name}" from marketplace.`)
      return
    }
    const refund = Math.round(item.price * 0.85)
    const nextCredits = credits + refund
    const nextOwned = ownedIds.filter((id) => id !== item.id)
    setCredits(nextCredits)
    setOwnedIds(nextOwned)
    saveCredits(nextCredits)
    saveOwnedItemIds(nextOwned)
    notify(`Sold "${item.name}" on the marketplace for +${refund} HC!`)
  }

  function createListing(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const p = Math.max(25, Math.min(5000, Math.round(Number(price) || 200)))
    const listing: MarketItem = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      category,
      price: p,
      creator: localStorage.getItem('holostage:name') || 'You',
      description: description.trim() || 'Community-created holographic drop.',
      accent,
      badge: `Listed · ${category}`,
      sellerOwned: true,
    }
    const next = [listing, ...customItems]
    setCustomItems(next)
    saveCustomMarketItems(next)
    setName('')
    setDescription('')
    setSellOpen(false)
    notify(`Listed "${listing.name}" for ${p} HC!`)
  }

  function topUp() {
    const next = credits + 500
    setCredits(next)
    saveCredits(next)
    notify('+500 HoloCredits added to your wallet!')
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
          <button
            type="button"
            onClick={topUp}
            className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#d7ff54] px-3.5 py-2 hover:bg-white"
            title="Add 500 demo HoloCredits"
          >
            ⚡ {credits} HC (+500)
          </button>
          <a href="/studio" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            Avatar &amp; AI Studio
          </a>
          <a href="/tickets" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            Tickets
          </a>
          <button
            type="button"
            onClick={() => setSellOpen(true)}
            className="cursor-pointer rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]"
          >
            + Sell Item
          </button>
        </div>
      </header>

      <JourneyBar current="market" completed={completedJourney} hint="Step 03 (Optional) · Unlock outfits, accessories & dances" />

      <section className="relative z-10 mx-auto mt-6 max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em]">Avatar Gear · Dances · Tour Merch</p>
            <h1 className="rv-head mt-2 text-[clamp(3rem,10vw,5.5rem)] italic leading-[0.82]">
              Virtual <span className="rv-outline">Market</span>
            </h1>
          </div>
          <div className="flex flex-wrap gap-1 rounded-full border-2 border-[#161616] bg-white/75 p-1 text-[0.62rem] font-bold uppercase backdrop-blur">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`cursor-pointer rounded-full px-3.5 py-2 transition-colors ${cat === c.id ? 'bg-[#161616] text-white' : 'hover:bg-black/5'}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((item) => {
            const owned = ownedIds.includes(item.id)
            return (
              <motion.article
                key={item.id}
                whileHover={still ? undefined : { y: -4 }}
                className="flex flex-col justify-between rounded-[26px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-4 shadow-[7px_7px_0_#161616]"
              >
                <div>
                  <div
                    className="relative grid h-32 place-items-center overflow-hidden rounded-2xl border-2 border-[#161616]"
                    style={{ background: `radial-gradient(circle at 30% 25%, ${item.accent}, #161616)` }}
                  >
                    <span className="rounded-full border border-[#161616] bg-white/90 px-3 py-1 text-[0.58rem] font-black uppercase tracking-wider">
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-3 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-black/55">by {item.creator}</p>
                  <h2 className="mt-0.5 font-cond text-2xl font-black uppercase italic leading-none">{item.name}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-black/75">{item.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t-2 border-[#161616]/15 pt-3">
                  <span className="font-cond text-2xl font-black italic">⚡ {item.price} HC</span>
                  {item.sellerOwned ? (
                    <button
                      type="button"
                      onClick={() => sellOwnItem(item)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#ff7168] px-3.5 py-1.5 text-[0.62rem] font-bold uppercase"
                    >
                      Unlist
                    </button>
                  ) : owned ? (
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#161616] px-3 py-1.5 text-[0.6rem] font-bold uppercase text-[#d7ff54]">
                        Owned ✓
                      </span>
                      <button
                        type="button"
                        onClick={() => sellOwnItem(item)}
                        className="cursor-pointer rounded-full border border-[#161616] bg-white px-2.5 py-1.5 text-[0.58rem] font-bold uppercase hover:bg-[#ff7168]"
                      >
                        Resell
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buy(item)}
                      className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#d7ff54] px-4 py-1.5 text-[0.65rem] font-bold uppercase hover:bg-white"
                    >
                      Buy Drop
                    </button>
                  )}
                </div>
              </motion.article>
            )
          })}
        </div>
      </section>

      {/* Sell / List Modal */}
      <AnimatePresence>
        {sellOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSellOpen(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={createListing}
              className="w-full max-w-md rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb] p-6 shadow-[12px_12px_0_#d7ff54]"
            >
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.15em]">Creator Listing</p>
              <h2 className="rv-head mt-1 text-4xl italic leading-none">Sell on Market</h2>
              <div className="mt-4 grid gap-3">
                <input
                  required
                  maxLength={40}
                  placeholder="Item Name (e.g. Chrome Pulse Shades)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MarketCategory)}
                    className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-xs font-bold uppercase outline-none"
                  >
                    <option value="outfit">Outfit</option>
                    <option value="accessory">Accessory</option>
                    <option value="dance">Dance Animation</option>
                    <option value="merch">Concert Merch</option>
                    <option value="collectible">Collectible</option>
                  </select>
                  <input
                    required
                    type="number"
                    min={25}
                    max={5000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Price (HC)"
                    className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-bold outline-none"
                  />
                </div>
                <input
                  maxLength={100}
                  placeholder="Short description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-11 rounded-full border-2 border-[#161616] bg-white px-4 text-sm font-semibold outline-none"
                />
                <div className="flex items-center gap-2 text-xs font-bold uppercase">
                  <span>Glow Accent:</span>
                  {['#d7ff54', '#9aece6', '#ff7168', '#c6adff', '#ffd36e'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccent(c)}
                      className={`size-7 cursor-pointer rounded-full border-2 ${accent === c ? 'border-[#161616] scale-110' : 'border-transparent'}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <button type="submit" className="h-11 flex-1 cursor-pointer rounded-full bg-[#161616] text-[0.7rem] font-bold uppercase text-white">
                  Publish Listing
                </button>
                <button type="button" onClick={() => setSellOpen(false)} className="h-11 cursor-pointer rounded-full border-2 border-[#161616] px-4 text-[0.7rem] font-bold uppercase">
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
