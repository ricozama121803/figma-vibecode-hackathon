import { useEffect, useRef } from 'react'
import { Toast, useLoginForm } from './shared'

/** 07 Retro Terminal / Developer UI: monospace, dark, compact, keyboard-first, no decorative motion. */
export default function TerminalStyle() {
  const f = useLoginForm()
  const emailRef = useRef<HTMLInputElement>(null)

  // Power-user shortcuts: "/" focuses email, Ctrl+. toggles password visibility.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        emailRef.current?.focus()
      }
      if (e.key === '.' && e.ctrlKey) f.togglePassword()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [f])

  const line = 'flex items-center gap-2 border border-[#1f2a1f] bg-[#0a0f0a] px-3 py-2 focus-within:border-[#4ade80]'

  return (
    <main className="min-h-dvh bg-[#050805] font-mono-dev text-[13px] text-[#b6f5c4]">
      <div className="flex items-center justify-between border-b border-[#1f2a1f] px-4 py-2 text-[11px] text-[#5e8a68]">
        <span>mello@cli ~ auth</span>
        <span className="flex items-center gap-2">
          <span className={`size-2 ${f.isReady ? 'bg-[#4ade80]' : 'bg-[#facc15]'}`} />
          {f.isReady ? 'READY' : 'AWAITING INPUT'}
        </span>
      </div>

      <div className="mx-auto max-w-xl px-4 py-12">
        <pre className="text-[#4ade80] leading-tight">{String.raw` _ __ ___   ___| | | ___
| '_ \` _ \ / _ \ | |/ _ \
| | | | | |  __/ | | (_) |
|_| |_| |_|\___|_|_|\___/`}</pre>
        <p className="mt-6 text-[#5e8a68]">$ mello login --interactive</p>
        <p className="mt-1">Authenticate to continue. Press <kbd className="border border-[#2f4a35] px-1">/</kbd> to focus.</p>

        <form onSubmit={f.onSubmit} className="mt-6 grid gap-3">
          <label className={line}>
            <span className="w-20 shrink-0 text-[#5e8a68]">email:</span>
            <input ref={emailRef} type="email" required autoComplete="email" placeholder="user@host" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className="min-w-0 flex-1 bg-transparent caret-[#4ade80] outline-none placeholder:text-[#2f4a35]" />
          </label>
          <label className={line}>
            <span className="w-20 shrink-0 text-[#5e8a68]">password:</span>
            <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" placeholder="********" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className="min-w-0 flex-1 bg-transparent caret-[#4ade80] outline-none placeholder:text-[#2f4a35]" />
            <button type="button" onClick={f.togglePassword} aria-pressed={f.showPassword} className="cursor-pointer text-[11px] text-[#5e8a68] hover:text-[#4ade80] focus-visible:outline focus-visible:outline-[#4ade80]">
              [{f.showPassword ? 'hide' : 'show'}]
            </button>
          </label>
          <button type="submit" disabled={!f.isReady} className="mt-2 cursor-pointer border border-[#4ade80] bg-[#4ade80] px-3 py-2 text-left font-bold text-[#050805] hover:bg-[#86efac] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-[#4ade80] disabled:cursor-not-allowed disabled:border-[#1f2a1f] disabled:bg-transparent disabled:font-normal disabled:text-[#2f4a35]">
            {'>'} submit <span className="float-right font-normal opacity-60">[enter]</span>
          </button>
        </form>

        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] text-[#5e8a68]">
          <span><kbd className="text-[#b6f5c4]">/</kbd> focus email</span>
          <span><kbd className="text-[#b6f5c4]">ctrl+.</kbd> toggle password</span>
          <span><kbd className="text-[#b6f5c4]">enter</kbd> submit</span>
          <a href="#" className="hover:text-[#4ade80]">--register</a>
        </div>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="border border-[#4ade80] bg-[#050805] px-3 py-2 font-mono-dev text-[13px] text-[#4ade80]" closeClassName="text-[#5e8a68] hover:text-[#4ade80]" closeLabel="[x]">
        ✓ session started (200 OK)
      </Toast>
    </main>
  )
}
