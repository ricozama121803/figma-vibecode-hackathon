/**
 * Central client state, catalogs, and localStorage persistence for HOLOSTAGE's customizable
 * 3D stages, performers, avatars, dances, digital tickets, and virtual marketplace.
 */

export type StageEnvironment = 'prism' | 'acid' | 'solar' | 'cathedral' | 'abyss'
export type ParticleStyle = 'dust' | 'embers' | 'stars' | 'matrix'
export type FloorStyle = 'rings' | 'grid' | 'hex'

export type StageConfig = {
  name: string
  environment: StageEnvironment
  topColor: string
  bottomColor: string
  laserEnabled: boolean
  laserColor: string
  laserCount: number
  beamIntensity: number
  particleStyle: ParticleStyle
  particleDensity: number
  floorStyle: FloorStyle
  glitchLevel: number
  bpm: number
  audioReactive: boolean
}

export type PerformerPersona = 'nova' | 'kairo' | 'vega'
export type PerformanceMode = 'singing' | 'hype' | 'riff' | 'levitate' | 'encore'

export type PerformerConfig = {
  persona: PerformerPersona
  mode: PerformanceMode
  lipSync: boolean
  energy: number
}

export type AvatarHair = 'long' | 'bob' | 'bun' | 'spiky' | 'twintails'
export type AvatarOutfit = 'gown' | 'jacket' | 'hoodie' | 'jumpsuit' | 'armor'
export type AvatarAccessory = 'none' | 'visor' | 'halo' | 'ears' | 'headphones' | 'mic'
export type AvatarExpression = 'happy' | 'hyped' | 'chill' | 'singing' | 'star'
export type DanceMove = 'bounce' | 'wave' | 'lasers' | 'spin' | 'shuffle' | 'headbang' | 'jump'

export type AvatarConfig = {
  paletteId: string
  hair: AvatarHair
  outfit: AvatarOutfit
  accessory: AvatarAccessory
  expression: AvatarExpression
  dance: DanceMove
}

export type AvatarPalette = {
  id: string
  name: string
  top: string
  bottom: string
  glow: string
}

export const AVATAR_PALETTES: AvatarPalette[] = [
  { id: 'acid', name: 'Acid Neon', top: '#d7ff54', bottom: '#9aece6', glow: '#d7ff54' },
  { id: 'prism', name: 'Cyber Prism', top: '#9aece6', bottom: '#ff4fd8', glow: '#5ef2ff' },
  { id: 'coral', name: 'Coral Blaze', top: '#ff7168', bottom: '#ffd36e', glow: '#ff7168' },
  { id: 'lilac', name: 'Lilac Dream', top: '#c6adff', bottom: '#5ef2ff', glow: '#c6adff' },
  { id: 'solar', name: 'Solar Gold', top: '#ffd36e', bottom: '#ff7168', glow: '#ffd36e' },
  { id: 'violet', name: 'Ultraviolet', top: '#a78bfa', bottom: '#ff4fd8', glow: '#a78bfa' },
]

export const STAGE_PRESETS: StageConfig[] = [
  {
    name: 'Cyber Prism',
    environment: 'prism',
    topColor: '#9aece6',
    bottomColor: '#ff4fd8',
    laserEnabled: true,
    laserColor: '#5ef2ff',
    laserCount: 6,
    beamIntensity: 0.85,
    particleStyle: 'dust',
    particleDensity: 1,
    floorStyle: 'rings',
    glitchLevel: 0.35,
    bpm: 118,
    audioReactive: true,
  },
  {
    name: 'Acid Rave',
    environment: 'acid',
    topColor: '#d7ff54',
    bottomColor: '#53663c',
    laserEnabled: true,
    laserColor: '#d7ff54',
    laserCount: 8,
    beamIntensity: 1,
    particleStyle: 'matrix',
    particleDensity: 1.35,
    floorStyle: 'grid',
    glitchLevel: 0.65,
    bpm: 132,
    audioReactive: true,
  },
  {
    name: 'Solar Flare',
    environment: 'solar',
    topColor: '#ffd36e',
    bottomColor: '#ff7168',
    laserEnabled: true,
    laserColor: '#ff7168',
    laserCount: 4,
    beamIntensity: 0.9,
    particleStyle: 'embers',
    particleDensity: 1.2,
    floorStyle: 'hex',
    glitchLevel: 0.25,
    bpm: 108,
    audioReactive: true,
  },
  {
    name: 'Ultraviolet Cathedral',
    environment: 'cathedral',
    topColor: '#c6adff',
    bottomColor: '#5ef2ff',
    laserEnabled: true,
    laserColor: '#c6adff',
    laserCount: 6,
    beamIntensity: 0.95,
    particleStyle: 'stars',
    particleDensity: 1.15,
    floorStyle: 'rings',
    glitchLevel: 0.2,
    bpm: 96,
    audioReactive: true,
  },
  {
    name: 'Deep Abyss',
    environment: 'abyss',
    topColor: '#5ef2ff',
    bottomColor: '#1f2937',
    laserEnabled: false,
    laserColor: '#5ef2ff',
    laserCount: 4,
    beamIntensity: 0.6,
    particleStyle: 'stars',
    particleDensity: 0.8,
    floorStyle: 'grid',
    glitchLevel: 0.45,
    bpm: 100,
    audioReactive: true,
  },
]

export const DEFAULT_STAGE: StageConfig = STAGE_PRESETS[0]

export const DEFAULT_PERFORMER: PerformerConfig = {
  persona: 'nova',
  mode: 'singing',
  lipSync: true,
  energy: 0.85,
}

export const DEFAULT_AVATAR: AvatarConfig = {
  paletteId: 'prism',
  hair: 'long',
  outfit: 'gown',
  accessory: 'visor',
  expression: 'happy',
  dance: 'bounce',
}

export const DANCE_MOVES: { id: DanceMove; label: string; emoji: string; locked?: boolean }[] = [
  { id: 'bounce', label: 'Holo Bounce', emoji: '🪩' },
  { id: 'wave', label: 'Liquid Wave', emoji: '🌊' },
  { id: 'lasers', label: 'Laser Hands', emoji: '⚡' },
  { id: 'spin', label: '360 Spin', emoji: '🌀' },
  { id: 'shuffle', label: 'Cyber Shuffle', emoji: '👟', locked: true },
  { id: 'headbang', label: 'Bass Drop', emoji: '🤘' },
  { id: 'jump', label: 'Zero-G Jump', emoji: '🚀', locked: true },
]

export const AVATAR_HAIR_OPTIONS: { id: AvatarHair; label: string }[] = [
  { id: 'long', label: 'Long Flow' },
  { id: 'bob', label: 'Neon Bob' },
  { id: 'bun', label: 'High Bun' },
  { id: 'spiky', label: 'Cyber Spike' },
  { id: 'twintails', label: 'Twin Tails' },
]

export const AVATAR_OUTFIT_OPTIONS: { id: AvatarOutfit; label: string; locked?: boolean }[] = [
  { id: 'gown', label: 'Holo Gown' },
  { id: 'hoodie', label: 'Neon Hoodie' },
  { id: 'jumpsuit', label: 'Prism Suit' },
  { id: 'jacket', label: 'Cyber Jacket', locked: true },
  { id: 'armor', label: 'Stage Armor', locked: true },
]

export const AVATAR_ACCESSORY_OPTIONS: { id: AvatarAccessory; label: string; locked?: boolean }[] = [
  { id: 'none', label: 'None' },
  { id: 'visor', label: 'Holo Visor' },
  { id: 'headphones', label: 'DJ Cans' },
  { id: 'ears', label: 'Synth Ears', locked: true },
  { id: 'halo', label: 'Prism Halo', locked: true },
  { id: 'mic', label: 'Stage Mic' },
]

export const AVATAR_EXPRESSION_OPTIONS: { id: AvatarExpression; label: string; glyph: string }[] = [
  { id: 'happy', label: 'Happy', glyph: '^‿^' },
  { id: 'hyped', label: 'Hyped', glyph: '>▽<' },
  { id: 'chill', label: 'Chill', glyph: '-‿-' },
  { id: 'singing', label: 'Singing', glyph: '•o•' },
  { id: 'star', label: 'Star-Eyed', glyph: '★‿★' },
]

export const PERFORMER_PERSONAS: { id: PerformerPersona; name: string; role: string; bio: string }[] = [
  { id: 'nova', name: 'Nova Synth', role: 'Hologram Vocalist', bio: 'Volumetric synth-pop siren with reactive lip-sync and fluid arm choreography.' },
  { id: 'kairo', name: 'Kairo Pulse', role: 'Cyber Bass DJ', bio: 'High-voltage stage commander with visor spikes and sharp beat-locked drops.' },
  { id: 'vega', name: 'Vega Aria', role: 'Celestial Soloist', bio: 'Zero-G holographic performer floating inside twin orbital halo rings.' },
]

export type TicketTier = 'GA' | 'VIP' | 'FOUNDER'
export type TicketDesign = 'prism' | 'acid' | 'coral' | 'obsidian'

export type DigitalTicket = {
  id: string
  serial: string
  concertCode: string
  concertTitle: string
  venue: string
  dateLabel: string
  holderName: string
  tier: TicketTier
  design: TicketDesign
  seat: string
  price: number
  resalePrice?: number
  status: 'owned' | 'listed' | 'transferred'
  transferredTo?: string
  transferCode?: string
  createdAt: string
}

export type ResaleListing = {
  id: string
  serial: string
  concertCode: string
  concertTitle: string
  dateLabel: string
  tier: TicketTier
  design: TicketDesign
  seat: string
  seller: string
  price: number
  originalPrice: number
  mine?: boolean
}

export type MarketCategory = 'outfit' | 'accessory' | 'dance' | 'merch' | 'collectible'

export type MarketItem = {
  id: string
  name: string
  category: MarketCategory
  price: number
  creator: string
  description: string
  accent: string
  badge: string
  unlockKey?: string
  sellerOwned?: boolean
}

export type ConcertEvent = {
  code: string
  title: string
  artist: string
  dateLabel: string
  venue: string
  basePrice: number
  accent: string
}

export const FEATURED_CONCERTS: ConcertEvent[] = [
  { code: 'HOLO01', title: 'Neon Prism Tour', artist: 'Nova Synth', dateLabel: 'Tonight · 9:00 PM', venue: 'Main HoloDome', basePrice: 35, accent: '#9aece6' },
  { code: 'ACID88', title: 'Sub-Zero Acid Rave', artist: 'Kairo Pulse', dateLabel: 'Fri · 11:00 PM', venue: 'Warehouse Sector 7', basePrice: 45, accent: '#d7ff54' },
  { code: 'VEGA26', title: 'Orbital Encore Live', artist: 'Vega Aria', dateLabel: 'Sat · 8:30 PM', venue: 'Skyline Spire', basePrice: 55, accent: '#c6adff' },
]

export const MARKET_CATALOG: MarketItem[] = [
  {
    id: 'mk-jacket',
    name: 'Cyber Kinetic Jacket',
    category: 'outfit',
    price: 320,
    creator: 'Kairo Lab',
    description: 'High-collar reflective jacket that unlocks for your 3D & crowd avatar.',
    accent: '#9aece6',
    badge: 'Outfit Unlock',
    unlockKey: 'outfit:jacket',
  },
  {
    id: 'mk-armor',
    name: 'Volumetric Stage Armor',
    category: 'outfit',
    price: 540,
    creator: 'Nova Atelier',
    description: 'Sculpted chrome-acid shoulder plates built for front-row drops.',
    accent: '#d7ff54',
    badge: 'Outfit Unlock',
    unlockKey: 'outfit:armor',
  },
  {
    id: 'mk-ears',
    name: 'Synth Frequency Ears',
    category: 'accessory',
    price: 210,
    creator: 'Vega Craft',
    description: 'Glowing harmonic emitter ears that pulse with the stage beat.',
    accent: '#ff7168',
    badge: 'Accessory Unlock',
    unlockKey: 'accessory:ears',
  },
  {
    id: 'mk-halo',
    name: 'Prism Crown Halo',
    category: 'accessory',
    price: 420,
    creator: 'HoloForge',
    description: 'Levitating holographic ring orbiting above your avatar.',
    accent: '#c6adff',
    badge: 'Accessory Unlock',
    unlockKey: 'accessory:halo',
  },
  {
    id: 'mk-shuffle',
    name: 'Cyber Shuffle Pack',
    category: 'dance',
    price: 260,
    creator: 'Kinetic Crew',
    description: 'High-BPM footwork choreography synced to the venue tempo.',
    accent: '#d7ff54',
    badge: 'Dance Unlock',
    unlockKey: 'dance:shuffle',
  },
  {
    id: 'mk-jump',
    name: 'Zero-G Levitation Jump',
    category: 'dance',
    price: 350,
    creator: 'Orbital Motion',
    description: 'Anti-gravity bounce move for encore drops and dance battles.',
    accent: '#9aece6',
    badge: 'Dance Unlock',
    unlockKey: 'dance:jump',
  },
  {
    id: 'mk-hoodie-merch',
    name: 'HOLOSTAGE Tour Hoodie (Physical + Holo)',
    category: 'merch',
    price: 680,
    creator: 'HOLOSTAGE Official',
    description: 'Heavyweight acid-lime tour hoodie plus matched digital badge.',
    accent: '#d7ff54',
    badge: 'Tour Merch',
  },
  {
    id: 'mk-vinyl',
    name: 'Prism Edition Holo-Vinyl',
    category: 'collectible',
    price: 490,
    creator: 'Nova Synth',
    description: 'Numbered 1/500 holographic disc collectible with backstage audio stem.',
    accent: '#ff4fd8',
    badge: 'Collectible',
  },
]

const INITIAL_RESALE: ResaleListing[] = [
  {
    id: 'rs-1',
    serial: 'HS-VIP-4092',
    concertCode: 'HOLO01',
    concertTitle: 'Neon Prism Tour',
    dateLabel: 'Tonight · 9:00 PM',
    tier: 'VIP',
    design: 'prism',
    seat: 'PIT-A12',
    seller: 'mika.wav',
    price: 72,
    originalPrice: 85,
  },
  {
    id: 'rs-2',
    serial: 'HS-FND-0184',
    concertCode: 'ACID88',
    concertTitle: 'Sub-Zero Acid Rave',
    dateLabel: 'Fri · 11:00 PM',
    tier: 'FOUNDER',
    design: 'acid',
    seat: 'STAGE-01',
    seller: 'dj_solaris',
    price: 120,
    originalPrice: 140,
  },
]

const KEYS = {
  stage: 'holostage:stage',
  performer: 'holostage:performer',
  avatar: 'holostage:avatar',
  tickets: 'holostage:tickets',
  resale: 'holostage:resale',
  credits: 'holostage:credits',
  unlocked: 'holostage:unlocked',
  inventory: 'holostage:inventory',
  marketCustom: 'holostage:marketCustom',
  journeyRole: 'holostage:journeyRole',
  journeySteps: 'holostage:journeySteps',
} as const

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors
  }
}

export function loadStageConfig(): StageConfig {
  return { ...DEFAULT_STAGE, ...readJson<Partial<StageConfig>>(KEYS.stage, {}) }
}
export function saveStageConfig(s: StageConfig) {
  writeJson(KEYS.stage, s)
}

export function loadPerformerConfig(): PerformerConfig {
  return { ...DEFAULT_PERFORMER, ...readJson<Partial<PerformerConfig>>(KEYS.performer, {}) }
}
export function savePerformerConfig(p: PerformerConfig) {
  writeJson(KEYS.performer, p)
}

export function loadAvatarConfig(): AvatarConfig {
  return { ...DEFAULT_AVATAR, ...readJson<Partial<AvatarConfig>>(KEYS.avatar, {}) }
}
export function saveAvatarConfig(a: AvatarConfig) {
  writeJson(KEYS.avatar, a)
}

export function avatarPaletteById(id: string): AvatarPalette {
  return AVATAR_PALETTES.find((p) => p.id === id) ?? AVATAR_PALETTES[1]
}

export function loadCredits(): number {
  const n = readJson<number>(KEYS.credits, 2500)
  return Number.isFinite(n) ? n : 2500
}
export function saveCredits(amount: number) {
  writeJson(KEYS.credits, Math.max(0, Math.round(amount)))
}

export function loadUnlocked(): string[] {
  return readJson<string[]>(KEYS.unlocked, [])
}
export function saveUnlocked(list: string[]) {
  writeJson(KEYS.unlocked, Array.from(new Set(list)))
}

export function isUnlocked(key: string | undefined, unlocked: string[]): boolean {
  if (!key) return true
  return unlocked.includes(key)
}

export function loadOwnedItemIds(): string[] {
  return readJson<string[]>(KEYS.inventory, [])
}
export function saveOwnedItemIds(ids: string[]) {
  writeJson(KEYS.inventory, Array.from(new Set(ids)))
}

export function loadCustomMarketItems(): MarketItem[] {
  return readJson<MarketItem[]>(KEYS.marketCustom, [])
}
export function saveCustomMarketItems(items: MarketItem[]) {
  writeJson(KEYS.marketCustom, items)
}

export function loadTickets(): DigitalTicket[] {
  const existing = readJson<DigitalTicket[] | null>(KEYS.tickets, null)
  if (existing) return existing
  const starter: DigitalTicket[] = [
    {
      id: 'tkt-starter-1',
      serial: 'HS-VIP-7741',
      concertCode: 'HOLO01',
      concertTitle: 'Neon Prism Tour',
      venue: 'Main HoloDome',
      dateLabel: 'Tonight · 9:00 PM',
      holderName: localStorage.getItem('holostage:name') || 'VIP Guest',
      tier: 'VIP',
      design: 'prism',
      seat: 'FRONT-04',
      price: 75,
      status: 'owned',
      createdAt: new Date().toISOString(),
    },
  ]
  writeJson(KEYS.tickets, starter)
  return starter
}
export function saveTickets(tickets: DigitalTicket[]) {
  writeJson(KEYS.tickets, tickets)
}

export function loadResaleListings(): ResaleListing[] {
  const existing = readJson<ResaleListing[] | null>(KEYS.resale, null)
  if (existing) return existing
  writeJson(KEYS.resale, INITIAL_RESALE)
  return INITIAL_RESALE
}
export function saveResaleListings(listings: ResaleListing[]) {
  writeJson(KEYS.resale, listings)
}

export type JourneyRole = 'fan' | 'dj'
export type JourneyStepId = 'studio' | 'tickets' | 'market' | 'concert' | 'dj'

export type JourneyStepDef = {
  id: JourneyStepId
  num: string
  label: string
  shortLabel: string
  description: string
  href: string
  optional?: boolean
}

export const FAN_JOURNEY_STEPS: JourneyStepDef[] = [
  { id: 'studio', num: '01', label: 'Build Avatar & Vibe', shortLabel: 'Studio', description: 'Use HoloAI or tune your 3D avatar and dance move.', href: '/studio' },
  { id: 'tickets', num: '02', label: 'Mint Holo-Ticket', shortLabel: 'Tickets', description: 'Pick a show, customize your foil pass, and mint your QR.', href: '/tickets' },
  { id: 'market', num: '03', label: 'Grab Drops', shortLabel: 'Market', description: 'Optional: unlock outfits, accessories, and dances.', href: '/marketplace', optional: true },
  { id: 'concert', num: '04', label: 'Enter Live Show', shortLabel: 'Join Live', description: 'Check in with your code to dance, chat, and light the stage.', href: '/concert' },
]

export const DJ_JOURNEY_STEPS: JourneyStepDef[] = [
  { id: 'studio', num: '01', label: 'Design 3D Stage', shortLabel: 'Stage AI', description: 'Generate lasers, floor FX, and your hologram performer.', href: '/studio?tab=ai' },
  { id: 'dj', num: '02', label: 'Create Concert & QR', shortLabel: 'DJ Setup', description: 'Sign in as host and launch a unique 6-character room.', href: '/dj' },
  { id: 'concert', num: '03', label: 'Go Live & Perform', shortLabel: 'Live Booth', description: 'Queue Spotify/YouTube tracks, run polls, and hype the crowd.', href: '/dj' },
]

export function loadJourneyRole(): JourneyRole {
  const role = readJson<string>(KEYS.journeyRole, 'fan')
  return role === 'dj' ? 'dj' : 'fan'
}

export function saveJourneyRole(role: JourneyRole) {
  writeJson(KEYS.journeyRole, role)
}

export function loadCompletedJourneySteps(): JourneyStepId[] {
  return readJson<JourneyStepId[]>(KEYS.journeySteps, [])
}

export function markJourneyStepDone(step: JourneyStepId): JourneyStepId[] {
  const current = loadCompletedJourneySteps()
  if (current.includes(step)) return current
  const next = [...current, step]
  writeJson(KEYS.journeySteps, next)
  return next
}
