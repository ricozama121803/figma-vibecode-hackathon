const LIVE_ORIGIN = 'https://figma-vibecode-hackathon.vercel.app'

/** QR codes must open on phones, so on localhost point them at the live site instead. */
export function publicOrigin() {
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? LIVE_ORIGIN : origin
}

export const passUrl = () => `${publicOrigin()}/pass`
