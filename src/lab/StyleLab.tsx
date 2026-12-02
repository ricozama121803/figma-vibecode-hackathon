import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { styles } from './styles'
import { UNIVERSAL_SUFFIX } from './styles/prompts'
import './lab.css'

const STORAGE_KEY = 'style-lab:current'

/** Hidden style lab (/lab): the same login screen in 15 UI styles, switchable from a floating bar. */
export default function StyleLab() {
  const [current, setCurrent] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return styles.some((s) => s.id === saved) ? saved! : styles[0].id
  })
  const [copied, setCopied] = useState(false)
  const reduceMotion = useReducedMotion()
  const index = styles.findIndex((s) => s.id === current)
  const active = styles[index]

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, current)
    setCopied(false)
    // Keep the active pill visible in the scrollable bar.
    document.getElementById(`pill-${current}`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [current])

  async function copyPrompt() {
    await navigator.clipboard.writeText(`${active.prompt}\n\n${UNIVERSAL_SUFFIX}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  // ←/→ cycle styles (ignored while typing in a field).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const step = e.key === 'ArrowRight' ? 1 : -1
      setCurrent(styles[(index + step + styles.length) % styles.length].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index])

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <active.Component />
        </motion.div>
      </AnimatePresence>

      <nav
        aria-label="UI style"
        className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-3 font-inter"
      >
        <div className="flex max-w-full flex-col items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-full bg-black/75 py-1 pl-3 pr-1 text-[11px] text-white/80 backdrop-blur">
            <span>
              <span className="text-white/40">{active.num}</span> {active.name} · {active.bestFor}
              <span className="hidden text-white/40 sm:inline"> · ← → to switch</span>
            </span>
            <button
              type="button"
              onClick={copyPrompt}
              title="Copy this style's prompt + universal suffix (paste into Figma Make or Claude)"
              className="ml-1 cursor-pointer rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white transition-colors hover:bg-white/25"
            >
              {copied ? 'Copied ✓' : 'Copy prompt'}
            </button>
          </div>
          <div className="flex max-w-[min(100%,56rem)] gap-1 overflow-x-auto rounded-full [scrollbar-width:none] border border-white/10 bg-black/80 p-1 shadow-2xl backdrop-blur">
            {styles.map((s) => (
              <button
                key={s.id}
                id={`pill-${s.id}`}
                type="button"
                onClick={() => setCurrent(s.id)}
                aria-pressed={s.id === current}
                className="relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-white/60 transition-colors hover:text-white aria-pressed:text-black"
              >
                {s.id === current && (
                  <motion.span
                    layoutId="style-pill"
                    className="absolute inset-0 rounded-full bg-white"
                    transition={reduceMotion ? { duration: 0 } : { type: 'spring', duration: 0.3, bounce: 0.15 }}
                  />
                )}
                <span className="relative">{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </>
  )
}
