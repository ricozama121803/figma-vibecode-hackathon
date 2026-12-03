const LIVE_ORIGIN = 'https://figma-vibecode-hackathon.vercel.app'

/** QR codes must open on phones, so on localhost point them at the live site instead. */
export function publicOrigin() {
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? LIVE_ORIGIN : origin
}

export const passUrl = () => `${publicOrigin()}/pass`

export const concertUrl = () => `${publicOrigin()}/concert`

/** AWS API Gateway WebSocket (Lambda + DynamoDB), deployed by infra/concert-ws/deploy.sh. Public endpoint. */
export const CONCERT_WS_URL = 'wss://a8xjoyx65c.execute-api.us-west-2.amazonaws.com/prod'

/** Tonight's soundtrack on Spotify (artist page; the embed shows top tracks). */
export const SPOTIFY_URL = 'https://open.spotify.com/artist/1Xyo4u8uXC1ZmMpatF05PJ'
export const SPOTIFY_EMBED = 'https://open.spotify.com/embed/artist/1Xyo4u8uXC1ZmMpatF05PJ?utm_source=generator&theme=0'
