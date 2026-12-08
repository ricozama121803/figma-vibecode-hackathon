import {
  AVATAR_PALETTES,
  type AvatarAccessory,
  type AvatarConfig,
  type AvatarExpression,
  type AvatarHair,
  type AvatarOutfit,
  type DanceMove,
  type FloorStyle,
  type ParticleStyle,
  type PerformerConfig,
  type PerformerPersona,
  type StageConfig,
  type StageEnvironment,
} from './holoState'

export type AiGenerationResult = {
  prompt: string
  title: string
  summary: string
  tags: string[]
  stage: StageConfig
  performer: PerformerConfig
  avatar: AvatarConfig
  reactiveFx: {
    beatSensitivity: number
    laserSweepSpeed: number
    glitchReactivity: number
    shockwaveRings: boolean
  }
}

export const AI_PROMPT_SUGGESTIONS = [
  'Tokyo cyberpunk rooftop rain with cyan & magenta lasers, visor jacket, and fast shuffle',
  'Golden solar eclipse temple with warm embers, halo crown, and slow levitating encore',
  'Acid warehouse rave at 136 BPM with matrix beams, spiky hair, and bass-drop headbang',
  'Ultraviolet cathedral dome with starlight dust, stage armor, and euphoric wave choreography',
]

function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * AI-Powered Customization Engine: parses natural language mood, color, tempo, outfit, and FX cues
 * into a synchronized Stage + Performer + Avatar + Dance + Music-Reactive FX configuration.
 */
export function generateWithHoloAI(rawPrompt: string): AiGenerationResult {
  const prompt = rawPrompt.trim() || 'Cyber prism neon holographic concert'
  const lower = prompt.toLowerCase()
  const h = hashStr(lower)
  const pick = <T,>(arr: T[], offset = 0): T => arr[(h + offset) % arr.length]

  let environment: StageEnvironment = 'prism'
  let topColor = '#9aece6'
  let bottomColor = '#ff4fd8'
  let laserColor = '#5ef2ff'
  let paletteId = 'prism'

  if (/acid|lime|rave|warehouse|techno|toxic|matrix|green/.test(lower)) {
    environment = 'acid'
    topColor = '#d7ff54'
    bottomColor = '#53663c'
    laserColor = '#d7ff54'
    paletteId = 'acid'
  } else if (/solar|gold|sun|fire|ember|desert|eclipse|warm|flame/.test(lower)) {
    environment = 'solar'
    topColor = '#ffd36e'
    bottomColor = '#ff7168'
    laserColor = '#ff7168'
    paletteId = 'solar'
  } else if (/violet|purple|cathedral|dream|celestial|space|galaxy|star/.test(lower)) {
    environment = 'cathedral'
    topColor = '#c6adff'
    bottomColor = '#5ef2ff'
    laserColor = '#c6adff'
    paletteId = 'lilac'
  } else if (/abyss|deep|dark|ocean|ice|midnight|blue/.test(lower)) {
    environment = 'abyss'
    topColor = '#5ef2ff'
    bottomColor = '#3b82f6'
    laserColor = '#5ef2ff'
    paletteId = 'violet'
  } else if (/coral|sunset|pink|tokyo|cyber|neon|magenta/.test(lower)) {
    environment = 'prism'
    topColor = '#9aece6'
    bottomColor = '#ff4fd8'
    laserColor = '#ff4fd8'
    paletteId = 'coral'
  } else {
    const pal = pick(AVATAR_PALETTES)
    paletteId = pal.id
    topColor = pal.top
    bottomColor = pal.bottom
    laserColor = pal.glow
  }

  const bpmMatch = lower.match(/\b(\d{2,3})\s*bpm\b/)
  const bpm = bpmMatch
    ? Math.max(75, Math.min(165, Number(bpmMatch[1])))
    : /fast|rave|hard|bass|techno|shuffle/.test(lower)
      ? 132
      : /slow|chill|ambient|dream|temple|ballad/.test(lower)
        ? 92
        : 112 + (h % 20)

  const particleStyle: ParticleStyle = /ember|fire|solar|flame|warm/.test(lower)
    ? 'embers'
    : /matrix|acid|code|digital|cyber/.test(lower)
      ? 'matrix'
      : /star|space|galaxy|cathedral|dream/.test(lower)
        ? 'stars'
        : 'dust'

  const floorStyle: FloorStyle = /grid|cyber|matrix|warehouse|techno/.test(lower)
    ? 'grid'
    : /hex|temple|solar|armor/.test(lower)
      ? 'hex'
      : 'rings'

  const hair: AvatarHair = /spike|spiky|punk|rave/.test(lower)
    ? 'spiky'
    : /bun|temple|elegant/.test(lower)
      ? 'bun'
      : /twin|anime|pop/.test(lower)
        ? 'twintails'
        : /bob|short/.test(lower)
          ? 'bob'
          : 'long'

  const outfit: AvatarOutfit = /jacket|cyber|rooftop|street/.test(lower)
    ? 'jacket'
    : /armor|chrome|warrior|temple/.test(lower)
      ? 'armor'
      : /hoodie|chill|street/.test(lower)
        ? 'hoodie'
        : /suit|orbital|space/.test(lower)
          ? 'jumpsuit'
          : 'gown'

  const accessory: AvatarAccessory = /halo|crown|temple|celestial/.test(lower)
    ? 'halo'
    : /ear|cat|anime/.test(lower)
      ? 'ears'
      : /dj|headphone|bass/.test(lower)
        ? 'headphones'
        : /mic|sing|vocal/.test(lower)
          ? 'mic'
          : 'visor'

  const expression: AvatarExpression = /hype|rave|bass|wild/.test(lower)
    ? 'hyped'
    : /chill|rain|ambient/.test(lower)
      ? 'chill'
      : /sing|encore|vocal/.test(lower)
        ? 'singing'
        : /star|dream|celestial/.test(lower)
          ? 'star'
          : 'happy'

  const dance: DanceMove = /shuffle|foot/.test(lower)
    ? 'shuffle'
    : /headbang|bass|drop|metal/.test(lower)
      ? 'headbang'
      : /jump|zero|levitat/.test(lower)
        ? 'jump'
        : /spin|twirl/.test(lower)
          ? 'spin'
          : /laser/.test(lower)
            ? 'lasers'
            : /wave|liquid|chill/.test(lower)
              ? 'wave'
              : 'bounce'

  const persona: PerformerPersona =
    environment === 'acid' ? 'kairo' : environment === 'cathedral' || environment === 'solar' ? 'vega' : 'nova'
  const mode = /encore|finale/.test(lower)
    ? 'encore'
    : /levitat|float|zero/.test(lower)
      ? 'levitate'
      : /riff|guitar|solo/.test(lower)
        ? 'riff'
        : /hype|rave|drop/.test(lower)
          ? 'hype'
          : 'singing'

  const titleWords = prompt
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 3)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
  const title = titleWords.length ? `${titleWords.join(' ')} HoloSet` : 'AI HoloSet'

  return {
    prompt,
    title,
    summary: `Synthesized ${environment.toUpperCase()} stage at ${bpm} BPM with ${particleStyle} particles, ${persona} performer in ${mode} mode, and ${outfit} avatar.`,
    tags: [
      `${bpm} BPM`,
      `${particleStyle} FX`,
      `${floorStyle} stage`,
      `${dance} dance`,
      'Music-reactive',
    ],
    stage: {
      name: title,
      environment,
      topColor,
      bottomColor,
      laserEnabled: !/no laser|minimal/.test(lower),
      laserColor,
      laserCount: /intense|rave|mega|lasers/.test(lower) ? 8 : 6,
      beamIntensity: /dark|abyss/.test(lower) ? 0.65 : 0.95,
      particleStyle,
      particleDensity: /storm|rain|heavy|embers/.test(lower) ? 1.4 : 1.05,
      floorStyle,
      glitchLevel: /glitch|cyber|acid|static/.test(lower) ? 0.6 : 0.25,
      bpm,
      audioReactive: true,
    },
    performer: {
      persona,
      mode,
      lipSync: true,
      energy: bpm >= 120 ? 1 : 0.85,
    },
    avatar: {
      paletteId,
      hair,
      outfit,
      accessory,
      expression,
      dance,
    },
    reactiveFx: {
      beatSensitivity: Number((0.75 + (bpm - 80) / 200).toFixed(2)),
      laserSweepSpeed: Number((bpm / 90).toFixed(2)),
      glitchReactivity: /glitch|cyber|acid/.test(lower) ? 0.85 : 0.45,
      shockwaveRings: true,
    },
  }
}
