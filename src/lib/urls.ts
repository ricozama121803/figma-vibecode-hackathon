const LIVE_ORIGIN = 'https://figma-vibecode-hackathon.vercel.app'

/** QR codes must open on phones, so on localhost point them at the live site instead. */
export function publicOrigin() {
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? LIVE_ORIGIN : origin
}

export const passUrl = () => `${publicOrigin()}/pass`

export const concertUrl = () => `${publicOrigin()}/concert`

/** AWS API Gateway WebSocket (Lambda + DynamoDB), deployed by infra/concert-ws/deploy.sh. Public endpoint. */
export const CONCERT_WS_URL = 'wss://e6i786heh7.execute-api.us-west-2.amazonaws.com/prod'
