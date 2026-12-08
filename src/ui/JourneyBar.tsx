import { useState } from 'react'
import {
  DJ_JOURNEY_STEPS,
  FAN_JOURNEY_STEPS,
  loadCompletedJourneySteps,
  loadJourneyRole,
  saveJourneyRole,
  type JourneyRole,
  type JourneyStepId,
} from '../lib/holoState'

type JourneyBarProps = {
  current: JourneyStepId
  completed?: JourneyStepId[]
  nextHref?: string
  nextLabel?: string
  hint?: string
}

/**
 * Persistent step-by-step guided journey bar shown across Studio, Tickets,
 * Marketplace, Concert Join, and DJ pages so users always know where they are and what's next.
 */
export default function JourneyBar({ current, completed, nextHref, nextLabel, hint }: JourneyBarProps) {
  const [role, setRole] = useState<JourneyRole>(() => (current === 'dj' ? 'dj' : loadJourneyRole()))
  const doneList = completed ?? loadCompletedJourneySteps()
  const steps = role === 'dj' ? DJ_JOURNEY_STEPS : FAN_JOURNEY_STEPS
  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === current),
  )
  const fallbackNext = steps[activeIndex + 1]
  const targetHref = nextHref ?? fallbackNext?.href
  const targetLabel = nextLabel ?? (fallbackNext ? `Next: ${fallbackNext.shortLabel} →` : undefined)

  function switchRole(next: JourneyRole) {
    setRole(next)
    saveJourneyRole(next)
  }

  return (
    <nav
      aria-label="Guided showtime steps"
      className="relative z-10 mx-auto mt-5 max-w-6xl rounded-[24px] border-2 border-[#161616] bg-[#e8f2eb]/90 p-3 shadow-[5px_5px_0_#161616] backdrop-blur"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="mr-1 inline-flex rounded-full border-2 border-[#161616] bg-white p-0.5 text-[0.56rem] font-bold uppercase">
            {(['fan', 'dj'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchRole(r)}
                className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${role === r ? 'bg-[#161616] text-[#d7ff54]' : 'hover:bg-black/5'}`}
              >
                {r === 'fan' ? 'Fan Guide' : 'DJ Guide'}
              </button>
            ))}
          </div>

          <ol className="flex flex-wrap items-center gap-1.5">
            {steps.map((s, idx) => {
              const isActive = s.id === current
              const isDone = doneList.includes(s.id)
              return (
                <li key={s.id} className="flex items-center gap-1.5">
                  {idx > 0 && <span aria-hidden className="hidden text-xs font-black opacity-35 sm:inline">→</span>}
                  <a
                    href={s.href}
                    className={`flex items-center gap-1.5 rounded-full border-2 border-[#161616] px-3 py-1 text-[0.6rem] font-bold uppercase transition-transform hover:-translate-y-0.5 ${
                      isActive
                        ? 'bg-[#d7ff54] text-[#161616] shadow-[2px_2px_0_#161616]'
                        : isDone
                          ? 'bg-[#161616] text-white'
                          : 'bg-white/85 text-[#161616]'
                    }`}
                  >
                    <span className={`font-cond text-xs font-black italic ${isActive ? 'text-[#161616]' : isDone ? 'text-[#d7ff54]' : 'text-black/55'}`}>
                      {isDone && !isActive ? '✓' : s.num}
                    </span>
                    <span>{s.shortLabel}</span>
                    {s.optional && <span className="hidden text-[0.52rem] opacity-55 md:inline">(opt)</span>}
                  </a>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hint && <span className="hidden text-[0.65rem] font-semibold text-black/70 xl:inline">{hint}</span>}
          {targetHref && targetLabel && (
            <a
              href={targetHref}
              className="rounded-full border-2 border-[#161616] bg-[#161616] px-3.5 py-1.5 text-[0.6rem] font-bold uppercase text-[#d7ff54] transition-transform hover:-translate-y-0.5"
            >
              {targetLabel}
            </a>
          )}
        </div>
      </div>
    </nav>
  )
}
