import { EyeIcon, Toast, useLoginForm } from './shared'

/** 09 Industrial / Technical: dense grid, thin dividers, semantic status colors, mono values. */
export default function IndustrialStyle() {
  const f = useLoginForm()
  const stats = [
    { k: 'UPTIME', v: '99.98', u: '%', ok: true },
    { k: 'LATENCY', v: '24', u: 'ms', ok: true },
    { k: 'QUEUE', v: '3', u: 'jobs', ok: false },
    { k: 'REGION', v: 'US-W2', u: '', ok: true },
  ]
  const input =
    'h-10 w-full border border-neutral-400 bg-white px-2.5 font-mono-dev text-sm outline-none focus:border-[#ff5f00] focus:outline focus:outline-2 focus:outline-[#ff5f00]/30'

  return (
    <main className="min-h-dvh bg-[#e7e6e2] font-inter text-neutral-900">
      <div className="h-2 bg-[repeating-linear-gradient(-45deg,#ff5f00_0_10px,#1a1a1a_10px_20px)]" />
      <header className="grid grid-cols-2 border-b border-neutral-400 text-[11px] font-semibold uppercase tracking-wider md:grid-cols-4">
        <div className="border-r border-neutral-400 px-4 py-2">MELLO / CTRL-01</div>
        <div className="px-4 py-2 md:border-r md:border-neutral-400">Station: Auth</div>
        <div className="hidden border-r border-neutral-400 px-4 py-2 md:block">Rev 4.2.0</div>
        <div className="hidden px-4 py-2 md:flex md:items-center md:gap-2">
          <span className="size-2 bg-emerald-600" /> All systems nominal
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-px bg-neutral-400 md:grid-cols-[1fr_1.2fr] md:border-x md:border-b md:border-neutral-400">
        <section className="bg-[#e7e6e2] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Operator access</p>
          <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight">Sign in</h1>
          <dl className="mt-8 grid grid-cols-2 gap-px border border-neutral-400 bg-neutral-400">
            {stats.map((s) => (
              <div key={s.k} className="bg-[#efeeea] p-3">
                <dt className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-neutral-500">
                  <span className={`size-1.5 ${s.ok ? 'bg-emerald-600' : 'bg-amber-500'}`} />
                  {s.k}
                </dt>
                <dd className="mt-1 font-mono-dev text-xl font-bold">
                  {s.v}
                  <span className="ml-1 text-xs font-normal text-neutral-500">{s.u}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <form onSubmit={f.onSubmit} className="grid content-start gap-4 bg-[#f4f3f0] p-6">
          <label className="grid gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
            <span className="flex justify-between"><span>[01] Operator ID</span><span className="font-mono-dev normal-case">email</span></span>
            <input type="email" required autoComplete="email" placeholder="op@mello.io" value={f.email} onChange={(e) => f.setEmail(e.target.value)} className={input} />
          </label>
          <label className="grid gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
            <span className="flex justify-between"><span>[02] Passkey</span><a href="#" className="normal-case text-[#c44900] hover:underline">reset</a></span>
            <div className="flex">
              <input type={f.showPassword ? 'text' : 'password'} required autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} className={input} />
              <button type="button" onClick={f.togglePassword} aria-label={f.showPassword ? 'Hide password' : 'Show password'} aria-pressed={f.showPassword} className="grid w-10 shrink-0 cursor-pointer place-items-center border border-l-0 border-neutral-400 bg-[#e7e6e2] hover:bg-neutral-300 [&_svg]:w-4">
                <EyeIcon open={f.showPassword} />
              </button>
            </div>
          </label>
          <div className="flex items-center justify-between border-y border-neutral-300 py-2 font-mono-dev text-[11px] text-neutral-600">
            <span>STATUS</span>
            <span className={f.isReady ? 'text-emerald-700' : 'text-amber-600'}>{f.isReady ? '■ ARMED' : '■ INCOMPLETE (2 FIELDS)'}</span>
          </div>
          <button type="submit" disabled={!f.isReady} className="h-11 cursor-pointer bg-[#ff5f00] text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-[#ff7a26] active:bg-[#e05400] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500">
            Authorize →
          </button>
        </form>
      </div>

      <Toast show={f.submitted} onClose={f.dismiss} className="border border-neutral-900 bg-[#f4f3f0] px-3 py-2 font-mono-dev text-xs uppercase" closeClassName="border border-neutral-400 px-1.5 hover:bg-neutral-200" closeLabel="ACK">
        <span className="size-2 bg-emerald-600" /> Access granted
      </Toast>
    </main>
  )
}
