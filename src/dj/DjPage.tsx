import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { supabase, hasBackend } from '../lib/supabase'
import { useSession } from '../lib/auth'
import { createConcert, deleteConcert, myConcerts, type Concert } from '../lib/concerts'
import { loadCompletedJourneySteps, loadPerformerConfig, loadStageConfig, markJourneyStepDone } from '../lib/holoState'
import { roomUrl } from '../lib/urls'
import { Arrow, LiquidField, WaveLogo } from '../ui/brand'
import JourneyBar from '../ui/JourneyBar'

const input =
  'h-14 w-full rounded-full border-2 border-[#161616] bg-white/70 px-6 text-base font-bold outline-none backdrop-blur placeholder:font-medium placeholder:text-black/40 focus:bg-white'

function PillButton({ children, disabled, type = 'submit' }: { children: string; disabled?: boolean; type?: 'submit' | 'button' }) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="flex h-14 w-full cursor-pointer items-center justify-between rounded-full border-2 border-[#161616] bg-[#d7ff54] py-1.5 pl-6 pr-1.5 text-[0.75rem] font-bold uppercase transition-[transform,box-shadow] duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#161616] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-none"
    >
      {children}
      <i className="grid size-10 place-items-center rounded-full bg-[#161616] text-white">
        <Arrow className="w-5" />
      </i>
    </button>
  )
}

/** Quick DJ account: email + password (sign up or sign in). */
function AuthForm() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setNote(null)
    const { data, error } =
      mode === 'signup'
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/dj` } })
        : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setNote({ kind: 'error', text: error.message })
    if (mode === 'signup' && !data.session) setNote({ kind: 'info', text: 'Check your email to confirm your account, then sign in.' })
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md">
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]">For DJs &amp; hosts</p>
      <h1 className="rv-head mt-3 text-[clamp(3.4rem,15vw,6rem)] italic leading-[0.78]">
        Host a
        <span className="rv-outline block">concert.</span>
      </h1>
      <p className="mt-5 max-w-xs text-sm leading-relaxed">Make a DJ account in seconds, spin up a concert, and put its QR on the big screen.</p>

      <div className="mt-7 inline-flex rounded-full border-2 border-[#161616] bg-white/50 p-1 text-[0.65rem] font-bold uppercase">
        {(['signup', 'signin'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`cursor-pointer rounded-full px-4 py-2 transition-colors ${mode === m ? 'bg-[#161616] text-white' : 'hover:bg-white/70'}`}
          >
            {m === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3">
        <input className={input} type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input
          className={input}
          type="password"
          required
          minLength={6}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          placeholder="Password (6+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PillButton disabled={busy}>{busy ? 'One sec…' : mode === 'signup' ? 'Create DJ account' : 'Sign in'}</PillButton>
      </div>
      {note && (
        <p role="status" className={`mt-4 rounded-2xl border-2 border-[#161616] px-4 py-3 text-sm font-semibold ${note.kind === 'error' ? 'bg-[#ff7168]' : 'bg-white/80'}`}>
          {note.text}
        </p>
      )}
    </form>
  )
}

/** Signed-in DJ: create concerts and open them. */
function Dashboard({ userId, email }: { userId: string; email: string }) {
  const still = useReducedMotion() ?? false
  const [concerts, setConcerts] = useState<Concert[] | null>(null)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    myConcerts(userId).then(setConcerts).catch((e) => setError(e.message))
  }, [userId])

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    setError(null)
    try {
      const c = await createConcert(title)
      markJourneyStepDone('dj')
      window.location.assign(`/c/${c.code}`)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  async function remove(c: Concert) {
    setConcerts((list) => list?.filter((x) => x.id !== c.id) ?? null)
    try {
      await deleteConcert(c.id)
    } catch (err) {
      setError((err as Error).message)
      setConcerts((list) => (list ? [c, ...list] : [c]))
    }
  }

  async function copy(code: string) {
    await navigator.clipboard?.writeText(roomUrl(code))
    setCopied(code)
    setTimeout(() => setCopied(null), 1500)
  }

  const stage = loadStageConfig()
  const performer = loadPerformerConfig()

  return (
    <div className="w-full max-w-xl">
      <div className="flex items-center justify-between gap-3 text-[0.65rem] font-bold uppercase tracking-[0.12em]">
        <span className="truncate">DJ · {email}</span>
        <button type="button" onClick={() => supabase?.auth.signOut()} className="shrink-0 cursor-pointer underline underline-offset-4">
          Sign out
        </button>
      </div>
      <h1 className="rv-head mt-4 text-[clamp(3rem,12vw,5.5rem)] italic leading-[0.8]">
        New <span className="rv-outline">concert</span>
      </h1>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#161616] bg-white/75 px-4 py-2.5 text-xs backdrop-blur">
        <span>
          <strong className="uppercase">Stage Ready:</strong> {stage.name} ({stage.bpm} BPM) · {performer.persona.toUpperCase()}
        </span>
        <a href="/studio?tab=stage" className="font-bold uppercase underline underline-offset-4">
          Edit in Studio →
        </a>
      </div>
      <form onSubmit={create} className="mt-4 grid gap-3">
        <input className={input} required maxLength={60} placeholder="Concert name, e.g. Friday Night Holo" value={title} onChange={(e) => setTitle(e.target.value)} />
        <PillButton disabled={busy || !title.trim()}>{busy ? 'Creating…' : 'Create concert + QR & Enter Booth'}</PillButton>
      </form>
      {error && <p className="mt-3 rounded-2xl border-2 border-[#161616] bg-[#ff7168] px-4 py-3 text-sm font-semibold">{error}</p>}

      <h2 className="mt-10 text-[0.65rem] font-bold uppercase tracking-[0.14em]">Your concerts</h2>
      <ul className="mt-3 grid gap-2">
        <AnimatePresence initial={false}>
          {concerts?.map((c) => (
            <motion.li
              key={c.id}
              layout={!still}
              initial={{ opacity: 0, y: still ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 rounded-[22px] border-2 border-[#161616] bg-white/70 p-2 pl-4 backdrop-blur"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-cond text-2xl font-black uppercase italic leading-none">{c.title}</p>
                <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-black/55">
                  Code {c.code} · {new Date(c.created_at).toLocaleDateString()}
                </p>
              </div>
              <button type="button" onClick={() => copy(c.code)} className="hidden cursor-pointer rounded-full px-3 py-2 text-[0.65rem] font-bold uppercase hover:bg-black/5 sm:block">
                {copied === c.code ? 'Copied' : 'Copy link'}
              </button>
              <button type="button" aria-label={`Delete ${c.title}`} onClick={() => remove(c)} className="cursor-pointer rounded-full px-3 py-2 text-[0.65rem] font-bold uppercase text-black/50 hover:bg-[#ff7168]/30 hover:text-black">
                Delete
              </button>
              <a href={`/c/${c.code}`} className="rounded-full bg-[#161616] px-4 py-2.5 text-[0.65rem] font-bold uppercase text-white hover:bg-[#2c2a2a]">
                Open →
              </a>
            </motion.li>
          ))}
        </AnimatePresence>
        {concerts?.length === 0 && <li className="text-sm text-black/60">No concerts yet. Create your first one above.</li>}
        {concerts === null && !error && <li className="text-sm text-black/60">Loading…</li>}
      </ul>
    </div>
  )
}

/** /dj: DJ sign-up/sign-in, then create concerts (each gets a unique code + QR). */
export default function DjPage() {
  const session = useSession()
  const completed = loadCompletedJourneySteps()
  const djStep = session ? 2 : 1

  return (
    <main className="relative isolate min-h-dvh overflow-x-hidden px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] font-dm text-[#161616] sm:px-6">
      <LiquidField />
      <div aria-hidden className="rv-grain" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-3">
        <a href="/" className="flex w-fit items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo />
          HOLOSTAGE
        </a>
        <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase">
          <a href="/studio?tab=stage" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            3D Stage Studio
          </a>
          <a href="/concert" className="rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]">
            Join with code →
          </a>
        </div>
      </header>

      <JourneyBar current="dj" completed={completed} hint="Step 02 · Host account & room launch" />

      <div className="relative z-10 mx-auto mt-6 max-w-xl">
        <div className="mb-5 flex flex-wrap items-center gap-1.5 text-[0.6rem] font-bold uppercase">
          {[
            [1, '1. DJ Account'],
            [2, '2. Name & Launch Room'],
            [3, '3. Queue Music & QR Live'],
          ].map(([n, label]) => (
            <span
              key={n}
              className={`rounded-full border-2 border-[#161616] px-3 py-1 ${
                djStep === n ? 'bg-[#d7ff54]' : Number(n) < djStep ? 'bg-[#161616] text-[#d7ff54]' : 'bg-white/70 opacity-65'
              }`}
            >
              {Number(n) < djStep ? `✓ ${label}` : label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 mx-auto flex max-w-xl justify-center">
        {!hasBackend ? (
          <p className="rounded-2xl border-2 border-[#161616] bg-white/80 p-5 font-semibold">DJ accounts need the Supabase backend. Add it to .env.local.</p>
        ) : session === undefined ? (
          <p className="font-semibold">Loading…</p>
        ) : session ? (
          <Dashboard userId={session.user.id} email={session.user.email ?? 'DJ'} />
        ) : (
          <AuthForm />
        )}
      </div>
    </main>
  )
}
