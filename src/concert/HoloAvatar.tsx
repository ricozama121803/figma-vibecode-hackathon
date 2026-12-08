import { motion } from 'motion/react'
import { avatarPaletteById, type AvatarConfig, type DanceMove } from '../lib/holoState'
import { paletteFor } from '../lib/hologram'

const EXPRESSION_FACE: Record<AvatarConfig['expression'], string> = {
  happy: '^ ‿ ^',
  hyped: '> ▽ <',
  chill: '- ‿ -',
  singing: '• o •',
  star: '★ ‿ ★',
}

function danceAnim(move: DanceMove, still: boolean, syncPhase = 0) {
  if (still) return undefined
  switch (move) {
    case 'jump':
      return { y: [0, -18, 0], scaleY: [1, 1.06, 0.94, 1] }
    case 'spin':
      return { rotateY: [0, 360], y: [0, -5, 0] }
    case 'wave':
      return { skewX: [-8, 8, -8], y: [0, -6, 0] }
    case 'lasers':
      return { y: [0, -8, 0], rotate: [-6, 6, -6] }
    case 'shuffle':
      return { x: [-6, 6, -6], y: [0, -5, 0] }
    case 'headbang':
      return { rotate: [-10, 10, -10], y: [0, 4, 0] }
    case 'bounce':
    default:
      return { y: [0, -7, 0], delay: syncPhase }
  }
}

/**
 * Interactive hologram crowd avatar reflecting custom hair, outfit, accessory, expression, palette, and dance move.
 */
export default function HoloAvatar({
  id,
  seed,
  avatar,
  danceOverride,
  still = false,
  className = 'w-12 sm:w-14',
}: {
  id: string
  seed: string
  avatar?: Partial<AvatarConfig> | null
  danceOverride?: DanceMove
  still?: boolean
  className?: string
}) {
  const pal = avatar?.paletteId ? avatarPaletteById(avatar.paletteId) : null
  const fallback = paletteFor(seed)
  const top = pal?.top ?? `rgb(${fallback.top.map((c) => c * 255).join(',')})`
  const bottom = pal?.bottom ?? `rgb(${fallback.bottom.map((c) => c * 255).join(',')})`
  const glow = pal?.glow ?? fallback.css

  const hair = avatar?.hair ?? 'long'
  const outfit = avatar?.outfit ?? 'gown'
  const accessory = avatar?.accessory ?? 'none'
  const expression = avatar?.expression ?? 'happy'
  const move = danceOverride ?? avatar?.dance ?? 'bounce'
  const gradId = `av-g-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <motion.svg
      viewBox="0 0 60 84"
      className={className}
      style={{ filter: `drop-shadow(0 0 7px ${glow})` }}
      animate={danceAnim(move, still)}
      transition={{
        duration: move === 'headbang' || move === 'shuffle' ? 0.36 : move === 'spin' ? 1.1 : 0.55,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>

      {/* Halo accessory behind head */}
      {accessory === 'halo' && <ellipse cx="30" cy="8" rx="13" ry="3.2" fill="none" stroke="#d7ff54" strokeWidth="2.2" />}

      {/* Hair back */}
      {hair === 'long' && <path d="M18 20 Q13 38 15 50 L45 50 Q47 38 42 20 Z" fill={`url(#${gradId})`} opacity="0.6" />}
      {hair === 'twintails' && (
        <g fill={`url(#${gradId})`} opacity="0.85">
          <path d="M18 18 Q8 26 10 45 L17 42 Q16 28 20 22 Z" />
          <path d="M42 18 Q52 26 50 45 L43 42 Q44 28 40 22 Z" />
        </g>
      )}
      {hair === 'bun' && <circle cx="30" cy="10" r="6" fill={`url(#${gradId})`} opacity="0.95" />}
      {hair === 'spiky' && (
        <path d="M19 19 L16 9 L24 14 L30 5 L36 14 L44 9 L41 19 Z" fill={`url(#${gradId})`} opacity="0.95" />
      )}

      {/* Synth ears */}
      {accessory === 'ears' && (
        <g fill="#ff7168" stroke="#161616" strokeWidth="1.2">
          <polygon points="18,16 14,5 24,13" />
          <polygon points="42,16 46,5 36,13" />
        </g>
      )}

      {/* Body / Outfit */}
      {outfit === 'gown' && <path d="M17 36 Q30 30 43 36 L49 78 L11 78 Z" fill={`url(#${gradId})`} opacity="0.92" />}
      {outfit === 'hoodie' && (
        <g fill={`url(#${gradId})`} opacity="0.92">
          <rect x="16" y="34" width="28" height="26" rx="7" />
          <rect x="19" y="58" width="9" height="20" rx="3" />
          <rect x="32" y="58" width="9" height="20" rx="3" />
        </g>
      )}
      {outfit === 'jacket' && (
        <g fill={`url(#${gradId})`} opacity="0.95">
          <path d="M14 35 L23 32 L30 39 L37 32 L46 35 L43 60 L17 60 Z" />
          <rect x="19" y="58" width="9" height="20" rx="3" />
          <rect x="32" y="58" width="9" height="20" rx="3" />
        </g>
      )}
      {outfit === 'armor' && (
        <g fill={`url(#${gradId})`} opacity="0.96">
          <polygon points="10,36 22,31 38,31 50,36 42,58 18,58" />
          <rect x="19" y="57" width="9" height="21" rx="2" />
          <rect x="32" y="57" width="9" height="21" rx="2" />
        </g>
      )}
      {outfit === 'jumpsuit' && (
        <path d="M17 35 Q30 31 43 35 L41 78 L32 78 L30 56 L28 78 L19 78 Z" fill={`url(#${gradId})`} opacity="0.92" />
      )}

      {/* Arms */}
      <g fill={`url(#${gradId})`} opacity="0.9">
        {move === 'lasers' ? (
          <>
            <path d="M17 37 L5 14 L10 12 L21 34 Z" />
            <path d="M43 37 L55 14 L50 12 L39 34 Z" />
          </>
        ) : (
          <>
            <path d="M17 37 L6 23 L10 20 L21 34 Z" />
            <path d="M43 37 L54 23 L50 20 L39 34 Z" />
          </>
        )}
      </g>

      {/* Stage Mic accessory */}
      {accessory === 'mic' && (
        <g>
          <line x1="51" y1="22" x2="54" y2="12" stroke="#ffffff" strokeWidth="2" />
          <circle cx="54" cy="11" r="3" fill="#d7ff54" />
        </g>
      )}

      {/* Head */}
      <circle cx="30" cy="22" r="11.5" fill={`url(#${gradId})`} opacity="0.96" />
      {hair === 'bob' && <path d="M18 22 Q18 10 30 10 Q42 10 42 22 Q39 16 30 16 Q21 16 18 22 Z" fill={`url(#${gradId})`} />}

      {/* Headphones */}
      {accessory === 'headphones' && (
        <g stroke="#161616" strokeWidth="2" fill="#d7ff54">
          <path d="M17 22 A13 13 0 0 1 43 22" fill="none" stroke="#d7ff54" strokeWidth="2.5" />
          <rect x="15" y="18" width="4" height="8" rx="2" />
          <rect x="41" y="18" width="4" height="8" rx="2" />
        </g>
      )}

      {/* Expression or Visor */}
      {accessory === 'visor' ? (
        <rect x="20" y="18" width="20" height="6" rx="3" fill="#161616" stroke="#d7ff54" strokeWidth="1.2" />
      ) : (
        <text x="30" y="24.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#161616">
          {EXPRESSION_FACE[expression]}
        </text>
      )}
    </motion.svg>
  )
}
