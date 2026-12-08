import { useEffect, useRef, useState } from 'react'
import { useVenueSpotify } from './spotify'

export type Source = 'spotify' | 'youtube' | 'soundcloud' | 'audio'
export type Track = { src?: Source; uri: string; title: string; artist: string }

export const SOURCE_LABEL: Record<Source, string> = { spotify: 'Spotify', youtube: 'YouTube', soundcloud: 'SoundCloud', audio: 'Audio file' }
export const sourceOf = (t: Track): Source => t.src ?? 'spotify'

/* ---------------- script loaders (once per page) ---------------- */
type YTPlayer = { loadVideoById: (id: string) => void; playVideo: () => void; destroy: () => void }
type YTNamespace = { Player: new (el: HTMLElement, opts: object) => YTPlayer }
type SCWidget = { load: (url: string, opts: object) => void; bind: (ev: string, cb: () => void) => void; play: () => void }
type SCNamespace = { Widget: ((el: HTMLIFrameElement) => SCWidget) & { Events: { FINISH: string; READY: string } } }
declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
    SC?: SCNamespace
    __ytApi?: Promise<YTNamespace>
    __scApi?: Promise<SCNamespace>
  }
}
function loadScript(src: string) {
  const s = document.createElement('script')
  s.src = src
  s.async = true
  document.body.appendChild(s)
  return s
}
function loadYouTubeApi() {
  window.__ytApi ??= new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT)
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    loadScript('https://www.youtube.com/iframe_api')
  })
  return window.__ytApi
}
function loadSoundCloudApi() {
  window.__scApi ??= new Promise((resolve) => {
    loadScript('https://w.soundcloud.com/player/api.js').onload = () => resolve(window.SC!)
  })
  return window.__scApi
}

/* ---------------- one player per source ---------------- */
type P = { uri: string; onEnded?: () => void }

function SpotifyPlayer({ uri, onEnded }: P) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  useVenueSpotify(el, uri, true, onEnded)
  return <div ref={setEl} className="h-20 [&_iframe]:block" />
}

function YouTubePlayer({ uri, onEnded }: P) {
  const box = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const loaded = useRef(uri)
  const ended = useRef(onEnded)
  ended.current = onEnded

  useEffect(() => {
    let dead = false
    const host = document.createElement('div')
    box.current!.appendChild(host)
    loadYouTubeApi().then((YT) => {
      if (dead) return
      player.current = new YT.Player(host, {
        videoId: loaded.current,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (e: { target: YTPlayer }) => e.target.playVideo(),
          onStateChange: (e: { data: number }) => e.data === 0 && ended.current?.(),
        },
      })
    })
    const el = box.current
    return () => {
      dead = true
      player.current?.destroy()
      player.current = null
      el?.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (loaded.current === uri) return
    loaded.current = uri
    player.current?.loadVideoById(uri)
  }, [uri])

  return <div ref={box} className="aspect-video w-full [&_iframe]:block [&_iframe]:size-full" />
}

function SoundCloudPlayer({ uri, onEnded }: P) {
  const frame = useRef<HTMLIFrameElement>(null)
  const widget = useRef<SCWidget | null>(null)
  const loaded = useRef(uri)
  const ended = useRef(onEnded)
  ended.current = onEnded
  const [initial] = useState(() => `https://w.soundcloud.com/player/?url=${encodeURIComponent(uri)}&auto_play=true&visual=false&show_comments=false&color=%23d7ff54`)

  useEffect(() => {
    let dead = false
    loadSoundCloudApi().then((SC) => {
      if (dead || !frame.current) return
      const w = SC.Widget(frame.current)
      widget.current = w
      w.bind(SC.Widget.Events.FINISH, () => ended.current?.())
    })
    return () => {
      dead = true
    }
  }, [])

  useEffect(() => {
    if (loaded.current === uri) return
    loaded.current = uri
    widget.current?.load(uri, { auto_play: true, visual: false, show_comments: false })
  }, [uri])

  return <iframe ref={frame} title="SoundCloud player" src={initial} allow="autoplay" className="block h-[120px] w-full" />
}

function AudioPlayer({ uri, onEnded }: P) {
  return (
    <div className="bg-[#161616] p-3">
      <audio src={uri} controls autoPlay onEnded={onEnded} className="w-full" />
    </div>
  )
}

/**
 * The room's music player. Follows the DJ's current track on every device, whatever the source.
 * `onEnded` is only passed on the DJ's device, which then advances the whole room to the next track.
 */
export function VenuePlayer({ track, onEnded }: { track: Track | null; onEnded?: () => void }) {
  if (!track) return null
  const src = sourceOf(track)
  // Keyed by source: switching e.g. Spotify → YouTube swaps players; same source just loads the next track.
  if (src === 'youtube') return <YouTubePlayer key="yt" uri={track.uri} onEnded={onEnded} />
  if (src === 'soundcloud') return <SoundCloudPlayer key="sc" uri={track.uri} onEnded={onEnded} />
  if (src === 'audio') return <AudioPlayer key="au" uri={track.uri} onEnded={onEnded} />
  return <SpotifyPlayer key="sp" uri={track.uri} onEnded={onEnded} />
}
