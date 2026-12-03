const LIVE_ORIGIN = 'https://figma-vibecode-hackathon.vercel.app'

/** QR codes must open on phones, so on localhost point them at the live site instead. */
export function publicOrigin() {
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? LIVE_ORIGIN : origin
}

export const joinUrl = () => `${import.meta.env.VITE_PUBLIC_ORIGIN || publicOrigin()}/concert`

/** AWS API Gateway WebSocket (Lambda + DynamoDB), deployed by infra/concert-ws/deploy.sh. Public endpoint. */
export const CONCERT_WS_URL: string = import.meta.env.VITE_CONCERT_WS_URL || 'wss://a8xjoyx65c.execute-api.us-west-2.amazonaws.com/prod'

/** Tonight's soundtrack on Spotify (artist page; the embed shows top tracks). */
export const SPOTIFY_URL = 'https://open.spotify.com/artist/1Xyo4u8uXC1ZmMpatF05PJ'
export const SPOTIFY_EMBED = 'https://open.spotify.com/embed/artist/1Xyo4u8uXC1ZmMpatF05PJ?utm_source=generator&theme=0'

/** Where a concert's QR points. Set VITE_PUBLIC_ORIGIN (e.g. http://192.168.x.x:5173) to test rooms from phones locally. */
export const roomUrl = (code: string) => `${import.meta.env.VITE_PUBLIC_ORIGIN || publicOrigin()}/c/${code}`
