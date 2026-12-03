import { useEffect, useRef, useState } from 'react'

/** Tonight's setlist: real Spotify tracks (from the artist page). Index = the venue's synced song index. */
export const TRACKS = [
  { title: 'One Of The Girls', uri: 'spotify:track:7CyPwkp0oE8Ro9Dd5CUDjW' },
  { title: 'Starboy', uri: 'spotify:track:7MXVkk9YMctZqd1Srtv4MB' },
  { title: 'Blinding Lights', uri: 'spotify:track:0VjIjW4GlUZAMYd2vXMi3b' },
  { title: 'Die For You', uri: 'spotify:track:2LBqCSwhJGcFQeTHMVGwy3' },
  { title: 'Timeless', uri: 'spotify:track:0FIDCNYYjNvPVimz5icugS' },
]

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
 * Mounts a Spotify embed into `el` and keeps it on the venue's current song: when the host changes the
 * song, every device loads and plays the same track. Playback starts after the fan's "Enter" tap
 * (browsers require a user gesture); if a browser still blocks it, the visible player's ▶ works.
 */
export function useVenueSpotify(el: HTMLElement | null, songIndex: number, enabled: boolean) {
  const ctrl = useRef<Controller | null>(null)
  const [ready, setReady] = useState(false)
  const uri = TRACKS[songIndex % TRACKS.length].uri
  const loaded = useRef(uri)

  useEffect(() => {
    if (!enabled || !el || ctrl.current) return
    let cancelled = false
    const host = document.createElement('div')
    el.appendChild(host)
    loadSpotifyApi().then((api) => {
      if (cancelled) return
      loaded.current = uri
      api.createController(host, { uri, width: '100%', height: 80 }, (c) => {
        if (cancelled) return c.destroy()
        ctrl.current = c
        c.addListener('ready', () => {
          setReady(true)
          c.play()
        })
      })
    })
    return () => {
      cancelled = true
      ctrl.current?.destroy()
      ctrl.current = null
      el.replaceChildren()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, el])

  // Host changed the song (or the real song arrived after the player was created) → switch to it.
  useEffect(() => {
    if (!ready || !ctrl.current || loaded.current === uri) return
    loaded.current = uri
    ctrl.current.loadUri(uri)
    ctrl.current.play()
  }, [uri, ready])

  return { ready, play: () => ctrl.current?.resume() }
}
