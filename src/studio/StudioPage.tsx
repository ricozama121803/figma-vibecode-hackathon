import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import {
  AVATAR_ACCESSORY_OPTIONS,
  AVATAR_EXPRESSION_OPTIONS,
  AVATAR_HAIR_OPTIONS,
  AVATAR_OUTFIT_OPTIONS,
  AVATAR_PALETTES,
  DANCE_MOVES,
  PERFORMER_PERSONAS,
  STAGE_PRESETS,
  isUnlocked,
  loadAvatarConfig,
  loadCompletedJourneySteps,
  loadPerformerConfig,
  loadStageConfig,
  loadUnlocked,
  markJourneyStepDone,
  saveAvatarConfig,
  savePerformerConfig,
  saveStageConfig,
  type AvatarConfig,
  type FloorStyle,
  type JourneyStepId,
  type ParticleStyle,
  type PerformanceMode,
  type PerformerConfig,
  type StageConfig,
} from '../lib/holoState'
import { AI_PROMPT_SUGGESTIONS, generateWithHoloAI, type AiGenerationResult } from '../lib/aiStudio'
import { LiquidField, WaveLogo } from '../ui/brand'
import JourneyBar from '../ui/JourneyBar'
import HoloAvatar from '../concert/HoloAvatar'

const STUDIO_STEPS: { id: 'ai' | 'stage' | 'avatar' | 'dance'; num: string; label: string; guide: string }[] = [
  { id: 'ai', num: '1/4', label: 'AI Vibe', guide: 'Start by describing your dream concert vibe—or skip ahead to customize manually.' },
  { id: 'stage', num: '2/4', label: '3D Stage & Artist', guide: 'Fine-tune the stage preset, laser colors, tempo, and holographic performer.' },
  { id: 'avatar', num: '3/4', label: '3D Avatar', guide: 'Style your crowd avatar with colors, hair, outfit, and expression.' },
  { id: 'dance', num: '4/4', label: 'Dance & Ready', guide: 'Pick your signature move, preview it live, and head to tickets or the show.' },
]

const Hologram3D = lazy(() => import('../concert/Hologram3D'))
const Avatar3D = lazy(() => import('../concert/Avatar3D'))

/**
 * /studio: Unified AI & 3D Customization Studio for 3D Stages, Holographic Performers,
 * 3D Avatars, Dance Choreography, and AI-Powered Prompt Synthesis.
 */
export default function StudioPage() {
  const still = useReducedMotion() ?? false
  const [tab, setTab] = useState<'ai' | 'stage' | 'avatar' | 'dance'>(() => {
    const p = new URLSearchParams(window.location.search).get('tab')
    return p === 'stage' || p === 'avatar' || p === 'dance' ? p : 'ai'
  })
  const [visited, setVisited] = useState<string[]>(() => [tab])
  const [completedJourney, setCompletedJourney] = useState<JourneyStepId[]>(() => loadCompletedJourneySteps())

  const stepIndex = STUDIO_STEPS.findIndex((s) => s.id === tab)
  const currentStep = STUDIO_STEPS[stepIndex]

  function goToStep(next: 'ai' | 'stage' | 'avatar' | 'dance') {
    setTab(next)
    setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]))
    if (next === 'dance') {
      setCompletedJourney(markJourneyStepDone('studio'))
    }
  }

  const [stage, setStage] = useState<StageConfig>(() => loadStageConfig())
  const [performer, setPerformer] = useState<PerformerConfig>(() => loadPerformerConfig())
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatarConfig())
  const [unlocked] = useState<string[]>(() => loadUnlocked())
  const [toast, setToast] = useState<string | null>(null)

  // AI generator state
  const [prompt, setPrompt] = useState(AI_PROMPT_SUGGESTIONS[0])
  const [aiBusy, setAiBusy] = useState(false)
  const [aiResult, setAiResult] = useState<AiGenerationResult | null>(null)

  // Live microphone audio-reactive meter
  const [micOn, setMicOn] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const micStream = useRef<MediaStream | null>(null)

  useEffect(() => {
    if (!micOn) {
      micStream.current?.getTracks().forEach((t) => t.stop())
      micStream.current = null
      setAudioLevel(0)
      return
    }
    let dead = false
    let raf = 0
    let ctx: AudioContext | null = null
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        if (dead) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        micStream.current = stream
        ctx = new AudioContext()
        const src = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 128
        src.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)
        const tick = () => {
          if (dead) return
          analyser.getByteFrequencyData(data)
          const avg = data.reduce((s, v) => s + v, 0) / (data.length * 255)
          setAudioLevel(Math.min(1, avg * 2.8))
          raf = requestAnimationFrame(tick)
        }
        tick()
      })
      .catch(() => {
        setMicOn(false)
        notify('Mic access denied — using BPM beat reactivity instead.')
      })

    return () => {
      dead = true
      cancelAnimationFrame(raf)
      ctx?.close()
      micStream.current?.getTracks().forEach((t) => t.stop())
    }
  }, [micOn])

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2800)
  }

  const updateStage = (patch: Partial<StageConfig>) => {
    const next = { ...stage, ...patch }
    setStage(next)
    saveStageConfig(next)
  }

  const updatePerformer = (patch: Partial<PerformerConfig>) => {
    const next = { ...performer, ...patch }
    setPerformer(next)
    savePerformerConfig(next)
  }

  const updateAvatar = (patch: Partial<AvatarConfig>) => {
    const next = { ...avatar, ...patch }
    setAvatar(next)
    saveAvatarConfig(next)
  }

  function runAi(e: FormEvent) {
    e.preventDefault()
    setAiBusy(true)
    setTimeout(() => {
      const res = generateWithHoloAI(prompt)
      setAiResult(res)
      setStage(res.stage)
      setPerformer(res.performer)
      setAvatar(res.avatar)
      saveStageConfig(res.stage)
      savePerformerConfig(res.performer)
      saveAvatarConfig(res.avatar)
      setAiBusy(false)
      setCompletedJourney(markJourneyStepDone('studio'))
      notify(`Applied AI bundle "${res.title}"! Review Stage or continue to Step 2.`)
    }, 380)
  }

  return (
    <main className="relative isolate min-h-dvh overflow-x-hidden px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] font-dm text-[#161616] sm:px-6">
      <LiquidField />
      <div aria-hidden className="rv-grain" />

      <header className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-2.5 font-blk text-sm tracking-[-0.06em]">
          <WaveLogo />
          HOLOSTAGE
        </a>
        <div className="flex flex-wrap items-center gap-2 text-[0.65rem] font-bold uppercase">
          <a href="/marketplace" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            Marketplace
          </a>
          <a href="/tickets" className="rounded-full border-2 border-[#161616] bg-white/75 px-3.5 py-2 hover:bg-white">
            Tickets
          </a>
          <a href="/concert" className="rounded-full bg-[#161616] px-4 py-2 text-white hover:bg-[#2c2a2a]">
            Join Live Room →
          </a>
        </div>
      </header>

      <JourneyBar current="studio" completed={completedJourney} hint="Step 01 of your showtime setup" />

      <section className="relative z-10 mx-auto mt-6 max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em]">
              Studio Step {currentStep.num} · {currentStep.label}
            </p>
            <h1 className="rv-head mt-2 text-[clamp(3rem,10vw,5.2rem)] italic leading-[0.82]">
              Holo <span className="rv-outline">Studio</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm font-medium text-black/75">{currentStep.guide}</p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-full border-2 border-[#161616] bg-white/75 p-1 text-[0.62rem] font-bold uppercase backdrop-blur">
            {STUDIO_STEPS.map((s, idx) => {
              const isDone = visited.includes(s.id) && idx < stepIndex
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStep(s.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors ${
                    tab === s.id ? 'bg-[#161616] text-white' : isDone ? 'bg-[#d7ff54]/60 text-[#161616]' : 'hover:bg-black/5'
                  }`}
                >
                  <span className="opacity-70">{isDone ? '✓' : `${idx + 1}.`}</span>
                  <span>{s.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* AI Generator Tab */}
        {tab === 'ai' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col gap-4 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-6 shadow-[8px_8px_0_#161616]">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]">AI-Powered Customization</p>
              <h2 className="rv-head text-3xl italic leading-none">Describe your concert vibe</h2>
              <p className="text-sm text-black/75">
                HoloAI generates a custom 3D stage, laser rig, holographic performer, avatar look, dance move, and music-reactive FX from a single prompt.
              </p>

              <form onSubmit={runAi} className="grid gap-3">
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. Neon Tokyo rooftop rain with magenta lasers, cyber jacket avatar, and 128 BPM shuffle"
                  className="rounded-2xl border-2 border-[#161616] bg-white p-4 text-sm font-semibold outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {AI_PROMPT_SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPrompt(s)}
                      className="cursor-pointer rounded-full border border-[#161616] bg-white/80 px-3 py-1 text-[0.6rem] font-bold hover:bg-[#d7ff54]"
                    >
                      Preset {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={aiBusy}
                  className="h-12 cursor-pointer rounded-full border-2 border-[#161616] bg-[#d7ff54] text-[0.72rem] font-bold uppercase shadow-[4px_4px_0_#161616] disabled:opacity-50"
                >
                  {aiBusy ? 'Synthesizing 3D Stage + Avatar + FX…' : '✨ Generate & Apply All'}
                </button>
              </form>

              {aiResult && (
                <div className="mt-2 rounded-2xl border-2 border-[#161616] bg-white p-4">
                  <p className="font-cond text-2xl font-black uppercase italic">{aiResult.title}</p>
                  <p className="mt-1 text-xs font-semibold text-black/75">{aiResult.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {aiResult.tags.map((t) => (
                      <span key={t} className="rounded-full bg-[#161616] px-2.5 py-1 text-[0.58rem] font-bold uppercase text-[#d7ff54]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto flex items-center gap-3 rounded-2xl border-2 border-[#161616] bg-white/80 p-3">
                <HoloAvatar id="ai-preview" seed="ai-preview" avatar={avatar} still={still} className="w-14 shrink-0" />
                <div className="min-w-0 text-xs">
                  <p className="font-bold uppercase">Synthesized Avatar</p>
                  <p className="truncate opacity-75">
                    {avatar.outfit} · {avatar.hair} · {avatar.accessory} · {avatar.dance}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t-2 border-[#161616]/15 pt-3">
                <span className="text-[0.62rem] font-bold uppercase opacity-60">Step 1 of 4</span>
                <button
                  type="button"
                  onClick={() => goToStep('stage')}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2.5 text-[0.65rem] font-bold uppercase text-[#d7ff54] transition-transform hover:-translate-y-0.5"
                >
                  Next: Tune 3D Stage →
                </button>
              </div>
            </div>

            <div className="flex flex-col rounded-[28px] border-2 border-[#161616] bg-[#161616] p-5 text-white shadow-[8px_8px_0_#d7ff54]">
              <div className="flex items-center justify-between">
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#d7ff54]">
                  Live 3D Stage · {stage.name} ({stage.bpm} BPM)
                </span>
                <button
                  type="button"
                  onClick={() => setMicOn((m) => !m)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[0.6rem] font-bold uppercase ${micOn ? 'bg-[#ff7168] text-[#161616]' : 'border border-white/30 text-white'}`}
                >
                  {micOn ? '🎙️ Mic Reactive ON' : '🎙️ Enable Mic FX'}
                </button>
              </div>
              <div className="relative mt-3 flex-1 min-h-[380px]">
                <Suspense fallback={<div className="h-full min-h-[380px]" />}>
                  <Hologram3D stage={stage} performer={performer} audioLevel={audioLevel} still={still} className="h-full min-h-[380px] w-full" />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        {/* 3D Stage & Artist Designer Tab */}
        {tab === 'stage' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.05fr]">
            <div className="grid gap-4 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-5 shadow-[8px_8px_0_#161616]">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Stage Presets</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STAGE_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => updateStage(p)}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${stage.name === p.name ? 'bg-[#d7ff54]' : 'bg-white'}`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-bold uppercase">
                <label className="grid gap-1">
                  Top Color
                  <input type="color" value={stage.topColor} onChange={(e) => updateStage({ topColor: e.target.value, name: 'Custom Stage' })} className="h-9 w-full cursor-pointer rounded-lg border-2 border-[#161616]" />
                </label>
                <label className="grid gap-1">
                  Bottom Color
                  <input type="color" value={stage.bottomColor} onChange={(e) => updateStage({ bottomColor: e.target.value, name: 'Custom Stage' })} className="h-9 w-full cursor-pointer rounded-lg border-2 border-[#161616]" />
                </label>
                <label className="grid gap-1">
                  Laser Color
                  <input type="color" value={stage.laserColor} onChange={(e) => updateStage({ laserColor: e.target.value, name: 'Custom Stage' })} className="h-9 w-full cursor-pointer rounded-lg border-2 border-[#161616]" />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-bold uppercase">
                <label className="grid gap-1">
                  Floor Geometry
                  <select value={stage.floorStyle} onChange={(e) => updateStage({ floorStyle: e.target.value as FloorStyle })} className="h-10 rounded-full border-2 border-[#161616] bg-white px-3">
                    <option value="rings">Concentric Rings</option>
                    <option value="grid">Cyber Grid</option>
                    <option value="hex">Hexagon Emitter</option>
                  </select>
                </label>
                <label className="grid gap-1">
                  Special FX Particles
                  <select value={stage.particleStyle} onChange={(e) => updateStage({ particleStyle: e.target.value as ParticleStyle })} className="h-10 rounded-full border-2 border-[#161616] bg-white px-3">
                    <option value="dust">Holo Dust</option>
                    <option value="embers">Rising Embers</option>
                    <option value="stars">Starlight</option>
                    <option value="matrix">Matrix Rain</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-bold uppercase">
                <label className="flex items-center justify-between rounded-2xl border-2 border-[#161616] bg-white px-3 py-2">
                  Lasers ({stage.laserCount})
                  <input type="checkbox" checked={stage.laserEnabled} onChange={(e) => updateStage({ laserEnabled: e.target.checked })} className="size-4 accent-[#161616]" />
                </label>
                <label className="grid gap-1">
                  Tempo: {stage.bpm} BPM
                  <input type="range" min={75} max={165} value={stage.bpm} onChange={(e) => updateStage({ bpm: Number(e.target.value) })} className="accent-[#161616]" />
                </label>
              </div>

              <div className="border-t-2 border-[#161616]/15 pt-3">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Holographic Performer &amp; Lip-Sync</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {PERFORMER_PERSONAS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updatePerformer({ persona: p.id })}
                      className={`cursor-pointer rounded-2xl border-2 border-[#161616] p-2.5 text-left ${performer.persona === p.id ? 'bg-[#161616] text-white' : 'bg-white'}`}
                    >
                      <p className="font-cond text-lg font-black uppercase italic leading-none">{p.name}</p>
                      <p className="mt-1 text-[0.62rem] opacity-75">{p.role}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {(['singing', 'hype', 'riff', 'levitate', 'encore'] as PerformanceMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updatePerformer({ mode: m })}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1 text-[0.6rem] font-bold uppercase ${performer.mode === m ? 'bg-[#d7ff54]' : 'bg-white'}`}
                    >
                      {m}
                    </button>
                  ))}
                  <label className="ml-auto flex items-center gap-1.5 text-[0.62rem] font-bold uppercase">
                    <input type="checkbox" checked={performer.lipSync} onChange={(e) => updatePerformer({ lipSync: e.target.checked })} className="accent-[#161616]" />
                    Lip-Sync
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t-2 border-[#161616]/15 pt-3">
                <button
                  type="button"
                  onClick={() => goToStep('ai')}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2 text-[0.65rem] font-bold uppercase hover:bg-black/5"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep('avatar')}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2 text-[0.65rem] font-bold uppercase text-[#d7ff54] transition-transform hover:-translate-y-0.5"
                >
                  Next: Customize 3D Avatar →
                </button>
              </div>
            </div>

            <div className="flex flex-col rounded-[28px] border-2 border-[#161616] bg-[#161616] p-5 text-white shadow-[8px_8px_0_#9aece6]">
              <div className="flex items-center justify-between">
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#9aece6]">
                  {performer.persona.toUpperCase()} · {performer.mode.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => setMicOn((m) => !m)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[0.6rem] font-bold uppercase ${micOn ? 'bg-[#ff7168] text-[#161616]' : 'border border-white/30 text-white'}`}
                >
                  {micOn ? '🎙️ Audio Sync ON' : '🎙️ Mic Sync'}
                </button>
              </div>
              <div className="mt-3 flex-1 min-h-[420px]">
                <Suspense fallback={<div className="h-full min-h-[420px]" />}>
                  <Hologram3D stage={stage} performer={performer} audioLevel={audioLevel} still={still} className="h-full min-h-[420px] w-full" />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        {/* 3D Avatar Creator Tab */}
        {tab === 'avatar' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="grid gap-4 rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-5 shadow-[8px_8px_0_#161616]">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Color Palette</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {AVATAR_PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateAvatar({ paletteId: p.id })}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${avatar.paletteId === p.id ? 'bg-[#161616] text-white' : 'bg-white'}`}
                    >
                      <span className="size-3 rounded-full" style={{ background: `linear-gradient(${p.top}, ${p.bottom})` }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Hairstyle</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVATAR_HAIR_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateAvatar({ hair: h.id })}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${avatar.hair === h.id ? 'bg-[#d7ff54]' : 'bg-white'}`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Outfit</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVATAR_OUTFIT_OPTIONS.map((o) => {
                    const ok = !o.locked || isUnlocked(`outfit:${o.id}`, unlocked)
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => (ok ? updateAvatar({ outfit: o.id }) : notify('Unlock this outfit in the Virtual Marketplace!'))}
                        className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${avatar.outfit === o.id ? 'bg-[#d7ff54]' : ok ? 'bg-white' : 'bg-black/10 opacity-65'}`}
                      >
                        {ok ? '' : '🔒 '}
                        {o.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Accessory</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVATAR_ACCESSORY_OPTIONS.map((a) => {
                    const ok = !a.locked || isUnlocked(`accessory:${a.id}`, unlocked)
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => (ok ? updateAvatar({ accessory: a.id }) : notify('Unlock this accessory in the Virtual Marketplace!'))}
                        className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${avatar.accessory === a.id ? 'bg-[#d7ff54]' : ok ? 'bg-white' : 'bg-black/10 opacity-65'}`}
                      >
                        {ok ? '' : '🔒 '}
                        {a.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Expression</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVATAR_EXPRESSION_OPTIONS.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => updateAvatar({ expression: ex.id })}
                      className={`cursor-pointer rounded-full border-2 border-[#161616] px-3 py-1.5 text-[0.62rem] font-bold uppercase ${avatar.expression === ex.id ? 'bg-[#161616] text-white' : 'bg-white'}`}
                    >
                      {ex.glyph} {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              <a href="/marketplace" className="text-xs font-bold underline underline-offset-4">
                Unlock more outfits, accessories &amp; dances in the Virtual Marketplace →
              </a>

              <div className="flex items-center justify-between gap-2 border-t-2 border-[#161616]/15 pt-3">
                <button
                  type="button"
                  onClick={() => goToStep('stage')}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2 text-[0.65rem] font-bold uppercase hover:bg-black/5"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep('dance')}
                  className="cursor-pointer rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2 text-[0.65rem] font-bold uppercase text-[#d7ff54] transition-transform hover:-translate-y-0.5"
                >
                  Next: Pick Dance Move →
                </button>
              </div>
            </div>

            <div className="flex flex-col rounded-[28px] border-2 border-[#161616] bg-[#161616] p-5 text-white shadow-[8px_8px_0_#d7ff54]">
              <div className="flex items-center justify-between">
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#d7ff54]">3D Avatar Preview (Drag to rotate)</span>
                <HoloAvatar id="studio-badge" seed="studio" avatar={avatar} still={still} className="w-10" />
              </div>
              <div className="mt-2 flex-1 min-h-[400px]">
                <Suspense fallback={<div className="h-full min-h-[400px]" />}>
                  <Avatar3D avatar={avatar} still={still} className="h-full min-h-[400px] w-full" />
                </Suspense>
              </div>
            </div>
          </div>
        )}

        {/* Dance Lab Tab */}
        {tab === 'dance' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-[28px] border-2 border-[#161616] bg-[#e8f2eb]/95 p-6 shadow-[8px_8px_0_#161616]">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em]">Dance &amp; Movement System</p>
              <h2 className="rv-head mt-1 text-4xl italic leading-none">Choose Your Signature Move</h2>
              <p className="mt-2 text-sm text-black/75">
                Perform moves in live concert rooms, join a friend’s Sync Squad, or challenge fans to 15-second Dance Battles.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {DANCE_MOVES.map((d) => {
                  const ok = !d.locked || isUnlocked(`dance:${d.id}`, unlocked)
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => (ok ? updateAvatar({ dance: d.id }) : notify('Unlock this dance pack in the Virtual Marketplace!'))}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 border-[#161616] p-3 text-left ${avatar.dance === d.id ? 'bg-[#d7ff54] shadow-[4px_4px_0_#161616]' : ok ? 'bg-white' : 'bg-black/10 opacity-65'}`}
                    >
                      <span className="font-cond text-xl font-black uppercase italic">
                        {d.emoji} {d.label}
                      </span>
                      <span className="text-[0.6rem] font-bold uppercase">{!ok ? '🔒 Market' : avatar.dance === d.id ? 'Equipped' : 'Equip'}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-6 rounded-2xl border-2 border-[#161616] bg-[#d7ff54] p-4">
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em]">✓ Step 01 Complete · Saved Automatically</p>
                <p className="mt-1 font-cond text-2xl font-black uppercase italic leading-none">Ready for the next step?</p>
                <p className="mt-1 text-xs font-medium text-black/80">
                  Your 3D stage ({stage.name}) and avatar ({avatar.outfit}) are synced across the platform.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToStep('avatar')}
                    className="cursor-pointer rounded-full border-2 border-[#161616] bg-white px-4 py-2 text-[0.65rem] font-bold uppercase"
                  >
                    ← Back
                  </button>
                  <a
                    href="/tickets"
                    onClick={() => markJourneyStepDone('studio')}
                    className="rounded-full border-2 border-[#161616] bg-[#161616] px-5 py-2 text-[0.65rem] font-bold uppercase text-[#d7ff54]"
                  >
                    Continue to Step 02: Mint Holo-Ticket →
                  </a>
                  <a
                    href="/dj"
                    onClick={() => markJourneyStepDone('studio')}
                    className="rounded-full border-2 border-[#161616] bg-white px-4 py-2 text-[0.65rem] font-bold uppercase"
                  >
                    Or Launch as DJ →
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-[28px] border-2 border-[#161616] bg-[#161616] p-6 text-white shadow-[8px_8px_0_#ff7168]">
              <p className="mb-3 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#ff7168]">
                Active Move: {DANCE_MOVES.find((d) => d.id === avatar.dance)?.label}
              </p>
              <div className="h-[340px] w-full">
                <Suspense fallback={<div className="h-full" />}>
                  <Avatar3D avatar={avatar} still={still} className="h-full w-full" />
                </Suspense>
              </div>
            </div>
          </div>
        )}
      </section>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border-2 border-[#161616] bg-[#d7ff54] px-5 py-2.5 text-xs font-bold uppercase shadow-[4px_4px_0_#161616]">
          {toast}
        </div>
      )}
    </main>
  )
}
