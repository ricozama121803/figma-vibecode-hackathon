import { useEffect, useRef, useState } from 'react'

type Controller = {
  loadUri: (uri: string) => void
  play: () => void
  resume: () => void
  pause: () => void
  addListener: (event: string, cb: (e: unknown) => void) => void
  destroy: () => void
}
type IFrameAPI = {
  createController: (el: HTMLElement, opts: { uri: string; width?: string | number; height?: string | number }, cb: (c: Controller) => void) => void
}
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void
    __spotifyApi?: Promise<IFrameAPI>
  }
}

/** Loads Spotify's iFrame API once (started early so it's ready by the time the fan taps "Enter"). */
export function loadSpotifyApi() {
  if (!window.__spotifyApi) {
    window.__spotifyApi = new Promise((resolve) => {
      window.onSpotifyIframeApiReady = resolve
      const s = document.createElement('script')
      s.src = 'https://open.spotify.com/embed/iframe-api/v1'
      s.async = true
      document.body.appendChild(s)
    })
  }
  return window.__spotifyApi
}

/**
 * Mounts a Spotify embed into `el` and keeps it on the room's current track: when the DJ changes the
 * track, every device loads and plays it. Playback starts after the fan's "Enter" tap (browsers require a
 * user gesture); if a browser still blocks it, the visible player's ▶ works. No player until there's a track.
 */
export function useVenueSpotify(el: HTMLElement | null, uri: string | null, enabled: boolean, onEnded?: () => void) {
  const ended = useRef(onEnded)
  ended.current = onEnded
  const ctrl = useRef<Controller | null>(null)
  const [ready, setReady] = useState(false)
  const loaded = useRef<string | null>(null)
  const hasTrack = !!uri

  useEffect(() => {
    if (!enabled || !el || !hasTrack || ctrl.current) return
    let cancelled = false
    const host = document.createElement('div')
    el.appendChild(host)
    loadSpotifyApi().then((api) => {
      if (cancelled || !uri) return
      loaded.current = uri
      api.createController(host, { uri, width: '100%', height: 80 }, (c) => {
        if (cancelled) return c.destroy()
        ctrl.current = c
        c.addListener('ready', () => {
          setReady(true)
          c.play()
        })
        // Detect the end of a track: it was playing near its end, then paused.
        let last = { paused: true, position: 0, duration: 0 }
        c.addListener('playback_update', (e) => {
          const d = (e as { data: { isPaused: boolean; position: number; duration: number } }).data
          if (d.isPaused && !last.paused && last.duration > 0 && last.position >= last.duration - 1500) ended.current?.()
          last = { paused: d.isPaused, position: d.position, duration: d.duration }
        })
      })
    })
    return () => {
      cancelled = true
      ctrl.current?.destroy()
      ctrl.current = null
      loaded.current = null
      setReady(false)
      el.replaceChildren()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, el, hasTrack])

  // DJ changed the track (or it arrived after the player was created) → switch to it.
  useEffect(() => {
    if (!ready || !ctrl.current || !uri || loaded.current === uri) return
    loaded.current = uri
    ctrl.current.loadUri(uri)
    ctrl.current.play()
  }, [uri, ready])

  return { ready }
}
