import { hasBackend } from './lib/supabase'

export default function App() {
  return (
    <main className="min-h-dvh grid place-items-center bg-slate-950 text-slate-100 p-6">
      <div className="text-center space-y-3">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Figma Vibecode Hackathon</h1>
        <p className="text-slate-400">Vite + React + TypeScript + Tailwind</p>
        <p className="text-sm text-emerald-400">✓ Auto-deployed from main</p>
        <p className={`text-sm ${hasBackend ? 'text-emerald-400' : 'text-amber-400'}`}>
          {hasBackend ? '✓ Supabase connected' : '○ No backend (mock data mode)'}
        </p>
      </div>
    </main>
  )
}
