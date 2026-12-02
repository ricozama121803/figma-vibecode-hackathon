import { motion, useReducedMotion } from 'motion/react'
import { hasBackend } from './lib/supabase'

export default function Home() {
  const reduceMotion = useReducedMotion()

  return (
    <main className="min-h-dvh grid place-items-center bg-slate-950 text-slate-100 p-6">
      <div className="text-center space-y-3">
        <motion.h1
          className="text-4xl sm:text-5xl font-bold tracking-tight"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          Figma Vibecode Hackathon
        </motion.h1>
        <p className="text-slate-400">Vite + React + TypeScript + Tailwind</p>
        <p className="text-sm text-emerald-400">✓ Auto-deployed from main</p>
        <p className={`text-sm ${hasBackend ? 'text-emerald-400' : 'text-amber-400'}`}>
          {hasBackend ? '✓ Supabase connected' : '○ No backend (mock data mode)'}
        </p>
      </div>
    </main>
  )
}
