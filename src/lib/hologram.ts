/**
 * Procedural hologram singer: builds a unique Lottie animation from a seed (the poster id), in the browser.
 * Same seed => same singer, so shared links always show the fan's own performer.
 *
 * Varies: color palette, hairstyle, outfit, which hand holds the mic, sway/arm choreography,
 * singing rhythm, glitch timing, and the song (picked from the artist's setlist).
 * TypeScript port + extension of scripts/make_hologram_lottie.py.
 */

type RGB = [number, number, number]
type Pt = [number, number]

const FR = 30
const OP = 90 // 3 s seamless loop
const W = 400
const H = 500
const INK: RGB = [0.04, 0.02, 0.1]

export const PALETTES: { name: string; top: RGB; mid: RGB; bottom: RGB; edge: RGB; css: string }[] = [
  { name: 'Prism', top: [0.37, 0.95, 1], mid: [0.66, 0.55, 0.98], bottom: [1, 0.31, 0.85], edge: [0.85, 1, 1], css: '#5ef2ff' },
  { name: 'Solar', top: [1, 0.83, 0.43], mid: [1, 0.54, 0.36], bottom: [1, 0.18, 0.53], edge: [1, 0.95, 0.8], css: '#ffd36e' },
  { name: 'Aurora', top: [0.2, 0.83, 0.6], mid: [0.37, 0.95, 1], bottom: [0.39, 0.4, 0.95], edge: [0.85, 1, 0.95], css: '#34d399' },
  { name: 'Ultraviolet', top: [0.85, 0.7, 1], mid: [0.55, 0.36, 0.96], bottom: [0.23, 0.1, 0.6], edge: [0.95, 0.9, 1], css: '#a78bfa' },
  { name: 'Synth', top: [1, 0.44, 0.81], mid: [0.73, 0.4, 1], bottom: [0.0, 0.8, 1], edge: [1, 0.9, 1], css: '#ff71ce' },
  { name: 'Ice', top: [0.9, 0.98, 1], mid: [0.55, 0.85, 1], bottom: [0.25, 0.5, 1], edge: [1, 1, 1], css: '#8ad8ff' },
]

const HAIR: { name: string; pts: Pt[] }[] = [
  { name: 'long', pts: [[166, 128], [160, 88], [182, 60], [220, 58], [244, 86], [246, 140], [256, 182], [232, 166], [226, 124]] },
  { name: 'bob', pts: [[164, 140], [160, 92], [182, 62], [220, 60], [242, 92], [238, 140], [224, 128], [176, 128]] },
  { name: 'high bun', pts: [[168, 112], [172, 78], [188, 62], [196, 34], [214, 30], [222, 50], [216, 62], [234, 82], [234, 112], [220, 96], [180, 96]] },
]

const OUTFIT: { name: string; pts: Pt[]; tension: number }[] = [
  { name: 'gown', pts: [[172, 172], [228, 172], [238, 204], [226, 282], [266, 440], [134, 440], [174, 282], [162, 204]], tension: 0.25 },
  { name: 'mini + boots', pts: [[172, 172], [228, 172], [236, 210], [230, 280], [248, 318], [222, 318], [218, 440], [204, 440], [200, 330], [196, 440], [182, 440], [178, 318], [152, 318], [170, 280], [164, 210]], tension: 0.12 },
  { name: 'jumpsuit', pts: [[172, 172], [228, 172], [234, 210], [228, 270], [236, 440], [210, 440], [200, 300], [190, 440], [164, 440], [172, 270], [166, 210]], tension: 0.15 },
]

// ---------- seeded randomness ----------
function hashSeed(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function rng(seed: string) {
  let a = hashSeed(seed)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Lottie helpers ----------
const EASE_I = { x: [0.42], y: [1] }
const EASE_O = { x: [0.58], y: [0] }
const stat = (k: unknown) => ({ a: 0, k })
function anim(frames: [number, number | number[]][], hold = false) {
  return {
    a: 1,
    k: frames.map(([t, v]) => ({ t, s: Array.isArray(v) ? v : [v], ...(hold ? { h: 1 } : { i: EASE_I, o: EASE_O }) })),
  }
}
/** Seamless loop of `cycles` oscillations between a and b over OP frames. */
function oscillate(a: number | number[], b: number | number[], cycles: number) {
  const step = OP / (cycles * 2)
  const frames: [number, number | number[]][] = []
  for (let i = 0; i <= cycles * 2; i++) frames.push([Math.round(i * step), i % 2 === 0 ? a : b])
  return anim(frames)
}
function tr(o: { p?: unknown; a?: unknown; r?: unknown; s?: unknown; op?: unknown } = {}) {
  const w = (v: unknown, d: unknown) => (v && typeof v === 'object' && 'a' in (v as object) ? v : stat(v ?? d))
  return { ty: 'tr', p: w(o.p, [0, 0]), a: w(o.a, [0, 0]), s: w(o.s, [100, 100]), r: w(o.r, 0), o: w(o.op, 100), sk: stat(0), sa: stat(0) }
}
const group = (items: unknown[], nm: string, t: Parameters<typeof tr>[0] = {}) => ({ ty: 'gr', nm, it: [...items, tr(t)] })

function smooth(points: Pt[], closed = true, tension = 0.35) {
  const n = points.length
  const ins: number[][] = []
  const outs: number[][] = []
  points.forEach((_, i) => {
    if (!closed && (i === 0 || i === n - 1)) {
      ins.push([0, 0])
      outs.push([0, 0])
      return
    }
    const [px, py] = points[(i - 1 + n) % n]
    const [nx, ny] = points[(i + 1) % n]
    const dx = ((nx - px) * tension) / 2
    const dy = ((ny - py) * tension) / 2
    ins.push([-dx, -dy])
    outs.push([dx, dy])
  })
  return { ty: 'sh', ks: stat({ i: ins, o: outs, v: points, c: closed }) }
}
const line = (points: Pt[]) => ({ ty: 'sh', ks: stat({ i: points.map(() => [0, 0]), o: points.map(() => [0, 0]), v: points, c: false }) })
const ellipse = (x: number, y: number, w: number, h: number) => ({ ty: 'el', p: stat([x, y]), s: stat([w, h]) })
const rect = (x: number, y: number, w: number, h: number, r = 0) => ({ ty: 'rc', p: stat([x, y]), s: stat([w, h]), r: stat(r) })
const fill = (c: RGB, o: number = 100) => ({ ty: 'fl', c: stat([...c, 1]), o: stat(o), r: 1 })
const stroke = (c: RGB, w: number, o: number = 100) => ({ ty: 'st', c: stat([...c, 1]), o: stat(o), w: stat(w), lc: 2, lj: 2 })
function gradient(p: (typeof PALETTES)[number], kind: 'gf' | 'gs', w = 0) {
  const g = {
    ty: kind,
    o: stat(100),
    r: 1,
    t: 1,
    s: stat([200, 50]),
    e: stat([200, 440]),
    g: { p: 3, k: stat([0, ...p.top, 0.5, ...p.mid, 1, ...p.bottom]) },
  }
  return kind === 'gs' ? { ...g, w: stat(w), lc: 2, lj: 2, ml: 4 } : g
}
function layer(ind: number, nm: string, shapes: unknown[], o: unknown = 100, extra: Record<string, unknown> = {}) {
  return {
    ddd: 0, ind, ty: 4, nm, sr: 1,
    ks: { o: typeof o === 'number' ? stat(o) : o, r: stat(0), p: stat([W / 2, H / 2, 0]), a: stat([W / 2, H / 2, 0]), s: stat([100, 100, 100]), ...(extra.ks as object) },
    ao: 0, shapes, ip: extra.ip ?? 0, op: extra.op ?? OP, st: extra.st ?? 0, bm: 0,
  }
}

export type Blob = { x: number; y: number; w: number; h: number; r: number; kind: 'hot' | 'cool' | 'dark' }
export type HologramMeta = { palette: string; color: string; hair: string; outfit: string; song: string; bpm: number; number: string; blobs: Blob[] }

/** Build a unique hologram singer for `seed`. `setlist` is the artist's songs (one is picked as "your song"). */
export function generateHologram(seed: string, setlist: string[] = ['Static Hearts']): { json: string; meta: HologramMeta } {
  const r = rng(seed)
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]
  const between = (a: number, b: number) => a + r() * (b - a)

  const pal = pick(PALETTES)
  const hair = pick(HAIR)
  const outfit = pick(OUTFIT)
  const flip = r() < 0.5 // which hand holds the mic
  const fx = (x: number) => (flip ? W - x : x)
  const fp = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [fx(x), y])

  const swayCycles = pick([1, 2])
  const swayAmp = between(1.5, 4.5) * (flip ? -1 : 1)
  const armCycles = pick([2, 3, 4])
  const armFrom = between(-12, -2)
  const armTo = between(6, 18)
  const bobCycles = pick([2, 3])
  const beats = pick([8, 10, 12]) // mouth movements per loop
  const bpm = Math.round((beats / 2 / (OP / FR)) * 60)

  const holo = () => [gradient(pal, 'gf'), stroke(pal.edge, 2, 70)]
  const holoArm = () => [gradient(pal, 'gs', 14)]
  const ghostColor: RGB = pal.bottom
  const ghost = () => [fill(ghostColor)]
  const ghostArm = () => [stroke(ghostColor, 14)]
  const bob = oscillate([0, 0], [0, between(2, 5)], bobCycles)

  const figure = (paint: () => unknown[], armPaint: () => unknown[]) => [
    group([rect(fx(180), 150, 14, 20, 7), line(fp([[178, 160], [170, 182]])), ...paint()], 'mic'),
    group([line(fp([[176, 182], [146, 214], [176, 160]])), ...armPaint()], 'mic arm'),
    group([line(fp([[224, 182], [262, 216], [302, 186]])), ...armPaint()], 'free arm', {
      a: [fx(224), 182], p: [fx(224), 182], r: oscillate(flip ? -armFrom : armFrom, flip ? -armTo : armTo, armCycles),
    }),
    group([ellipse(200, 120, 58, 64), ...paint()], 'head', { p: bob }),
    group([rect(200, 162, 16, 22, 4), ...paint()], 'neck'),
    group([smooth(fp(hair.pts)), ...paint()], 'hair', { p: bob }),
    group([smooth(fp(outfit.pts), true, outfit.tension), ...paint()], 'outfit'),
  ]
  const sway = (items: unknown[]) => [group(items, 'sway', { a: [200, 440], p: [200, 440], r: oscillate(-swayAmp, swayAmp, swayCycles) })]

  // Singing mouth: random open/close rhythm, closed at the loop seam.
  const mouth: [number, number[]][] = [[0, [12, 6]]]
  for (let i = 1; i < beats; i++) {
    const t = Math.round((i * OP) / beats)
    mouth.push([t, i % 2 ? [between(13, 17), between(12, 20)] : [12, between(5, 9)]])
  }
  mouth.push([OP, [12, 6]])
  const face = [
    group([line([[184, 116], [190, 120], [196, 116]]), line([[206, 116], [212, 120], [218, 116]]), stroke(INK, 3, 80)], 'eyes', { p: bob }),
    group([{ ty: 'el', p: stat([fx(200) + (flip ? -2 : 2) * 0, 140]), s: anim(mouth) }, fill(INK, 85)], 'mouth', { p: bob }),
  ]

  // Flicker + glitch at random moments.
  const glitchAt = [Math.floor(between(8, 35)), Math.floor(between(45, 80))]
  const flicker = anim(
    [[0, 92], [glitchAt[0], 50], [glitchAt[0] + 2, 92], [glitchAt[1], 60], [glitchAt[1] + 2, 92], [OP, 92]],
    true,
  )
  const off = between(5, 9)
  const ghostPos = anim(
    [[0, [W / 2, H / 2, 0]], [glitchAt[0], [W / 2 + off, H / 2, 0]], [glitchAt[0] + 3, [W / 2, H / 2, 0]], [glitchAt[1], [W / 2 - off, H / 2, 0]], [glitchAt[1] + 3, [W / 2, H / 2, 0]]],
    true,
  )
  const ghostOp = anim([[0, 0], [glitchAt[0], 45], [glitchAt[0] + 3, 0], [glitchAt[1], 40], [glitchAt[1] + 3, 0]], true)

  const layers: unknown[] = []
  let ind = 1
  const accent: RGB = pal.top

  // Music notes (two passes so the loop is seamless)
  const note = (x: number) => [group([ellipse(x, 0, 14, 10), rect(x + 6, -14, 3, 28), line([[x + 7, -28], [x + 16, -20]]), fill(accent), stroke(accent, 3)], 'note')]
  const noteSlots: [number, number][] = [[-45, fx(290)], [0, fx(300)], [Math.floor(between(10, 25)), fx(110)], [45, fx(290)], [Math.floor(between(55, 70)), fx(100)]]
  for (const [start, x] of noteSlots) {
    layers.push(layer(ind++, 'note', note(x), anim([[0, 0], [10, 90], [45, 70], [60, 0]]), {
      ip: Math.max(0, start), op: Math.min(OP, start + 60), st: start,
      ks: { a: stat([0, 0, 0]), p: anim([[0, [0, 230, 0]], [60, [x > 200 ? 20 : -20, 80, 0]]]) },
    }))
  }
  // Sound waves out of the mic
  for (const start of [-30, 0, 30, 60]) {
    layers.push(layer(ind++, 'wave', [group([{ ty: 'el', p: stat([0, 0]), s: anim([[0, [16, 16]], [60, [170, 170]]]) }, stroke(accent, 3)], 'ring')], anim([[0, 80], [60, 0]]), {
      ip: Math.max(0, start), op: Math.min(OP, start + 60), st: start,
      ks: { a: stat([0, 0, 0]), p: stat([fx(178), 150, 0]) },
    }))
  }
  layers.push(layer(ind++, 'face', sway(face), flicker))
  layers.push(layer(ind++, 'singer', sway(figure(holo, holoArm)), flicker))
  layers.push(layer(ind++, 'glitch ghost', sway(figure(ghost, ghostArm)), ghostOp, { ks: { p: ghostPos } }))

  const json = JSON.stringify({ v: '5.7.0', fr: FR, ip: 0, op: OP, w: W, h: H, nm: `Hologram ${seed}`, ddd: 0, assets: [], layers })
  return {
    json,
    meta: {
      palette: pal.name,
      color: pal.css,
      hair: hair.name,
      outfit: outfit.name,
      song: pick(setlist),
      bpm,
      number: String(hashSeed(seed) % 10000).padStart(4, '0'),
      // Unique "liquid thermal" background for this pass (positions in %).
      blobs: Array.from({ length: 7 }, (_, i) => ({
        x: between(-35, 55),
        y: between(-15, 85),
        w: between(55, 95),
        h: between(28, 50),
        r: between(-40, 40),
        kind: (i < 2 ? 'dark' : i < 5 ? 'hot' : 'cool') as Blob['kind'],
      })),
    },
  }
}

/** Quick palette lookup for a seed (used for crowd avatars without generating a full Lottie). */
export function paletteFor(seed: string) {
  return PALETTES[hashSeed(seed) % PALETTES.length]
}
export const seedNumber = (seed: string) => hashSeed(seed)
