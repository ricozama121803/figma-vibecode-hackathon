/** Shared brand bits for the liquid "Reverb" look (landing + concert room). */
export const LIQUID = { ink: '#161616', aqua: '#9aece6', coral: '#ff7168', lilac: '#c6adff', olive: '#53663c', cream: '#efffdc', acid: '#d7ff54', paper: '#e8f2eb' }

export function Arrow({ className = 'w-4' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M5 12h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function WaveLogo({ invert = false }: { invert?: boolean }) {
  return (
    <span aria-hidden className={`grid size-9 place-content-center gap-[3px] rounded-full ${invert ? 'bg-[#e8f4ee]' : 'bg-[#161616]'}`}>
      {[5, 0, -5].map((r) => (
        <i key={r} className={`block h-0.5 w-[17px] rounded-full ${invert ? 'bg-[#161616]' : 'bg-[#e8f4ee]'}`} style={{ transform: `rotate(${r}deg)` }} />
      ))}
    </span>
  )
}

/** The animated liquid blob field (absolute, fills its relative parent). */
export function LiquidField({ dim = false }: { dim?: boolean }) {
  const L = LIQUID
  return (
    <div aria-hidden className="rv-liquid" style={dim ? { opacity: 0.55 } : undefined}>
      <span className="rv-blob" style={{ top: '-24%', left: '27%', width: '45%', height: '85%', background: L.coral, rotate: '22deg' }} />
      <span className="rv-blob" style={{ top: '18%', left: '-14%', width: '70%', height: '54%', background: '#a9fff1', animationDelay: '-5s' }} />
      <span className="rv-blob" style={{ top: '-18%', right: '-8%', width: '54%', height: '55%', background: L.olive, animationDelay: '-8s' }} />
      <span className="rv-blob" style={{ right: '-16%', bottom: '-24%', width: '78%', height: '65%', background: L.lilac, animationDelay: '-11s' }} />
      <span className="rv-blob" style={{ bottom: '-27%', left: '-10%', width: '67%', height: '57%', background: '#f3ffdb', animationDelay: '-3s' }} />
    </div>
  )
}
