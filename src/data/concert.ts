/** Mock data for the Holographic Concert landing page (no backend needed). */

export type Show = {
  id: string
  artist: string
  title: string
  date: string
  city: string
  venue: string
  format: string
  price: number
  hue: string // gradient used for the ticket "poster"
  soldPct: number
  setlist: string[]
}

export const shows: Show[] = [
  {
    id: 'nova',
    artist: 'NOVA-9',
    title: 'Signal Bloom Tour',
    date: 'DEC 12',
    city: 'Los Angeles',
    venue: 'Prism Dome',
    format: 'Full hologram',
    price: 48,
    hue: 'from-[#5ef2ff] via-[#8b5cf6] to-[#ff4fd8]',
    soldPct: 92,
    setlist: ['Signal Bloom', 'Static Hearts', 'Neon Satellite', 'Zero Gravity Kiss', 'Pixel Rain'],
  },
  {
    id: 'lumi',
    artist: 'Lumi Ray',
    title: 'Afterglow Live',
    date: 'DEC 19',
    city: 'Tokyo',
    venue: 'Neon Hall',
    format: 'Hologram + live band',
    price: 62,
    hue: 'from-[#ff4fd8] via-[#ff8a5c] to-[#ffd36e]',
    soldPct: 74,
    setlist: ['Afterglow', 'Lightyear Lullaby', 'Golden Hour Ghost', 'Prism Heart', 'Slow Motion Sun'],
  },
  {
    id: 'choir',
    artist: 'The Phantom Choir',
    title: 'Echoes in Light',
    date: 'JAN 07',
    city: 'Berlin',
    venue: 'Kraftwerk Arena',
    format: 'Volumetric choir',
    price: 39,
    hue: 'from-[#34d399] via-[#5ef2ff] to-[#6366f1]',
    soldPct: 58,
    setlist: ['Ghost in the Chorus', 'Echoes in Light', 'Hymn for Machines', 'Cathedral of Lasers', 'Afterimage'],
  },
  {
    id: 'aura',
    artist: 'AURA × Kaito',
    title: 'Two Worlds',
    date: 'JAN 21',
    city: 'Seoul',
    venue: 'Hyperstage',
    format: 'Real + virtual duet',
    price: 55,
    hue: 'from-[#a78bfa] via-[#f472b6] to-[#5ef2ff]',
    soldPct: 81,
    setlist: ['Two Worlds', 'Mirror Signal', 'Between Frames', 'Duet for a Hologram', 'Real Enough'],
  },
]

export type Song = { id: string; title: string; votes: number }

export const encoreSongs: Song[] = [
  { id: 'a', title: 'Static Hearts', votes: 4210 },
  { id: 'b', title: 'Lightyear Lullaby', votes: 3655 },
  { id: 'c', title: 'Ghost in the Chorus', votes: 2980 },
]

export const reactions = ['🔥', '💜', '👏', '✨', '🎤'] as const

export const features = [
  {
    title: 'Volumetric stages',
    body: 'Life-size hologram performers rendered in 3D light, visible from every seat.',
    icon: 'stage',
  },
  {
    title: 'You steer the show',
    body: 'Vote the encore, request the setlist, and send reactions that light up the venue.',
    icon: 'vote',
  },
  {
    title: 'Holo-merch drops',
    body: 'Collect limited virtual merch that unlocks the moment the beat drops.',
    icon: 'merch',
  },
] as const

/** The one show with seats left: everyone ends up in the same virtual concert room. */
export const LIVE_SHOW_ID = 'nova'
