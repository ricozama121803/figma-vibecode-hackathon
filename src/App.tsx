import { lazy, Suspense } from 'react'
import Landing from './landing/Landing'

// Lazy-loaded routes keep the landing page fast.
const StyleLab = lazy(() => import('./lab/StyleLab')) // /lab: hidden UI style lab
const Rocket = lazy(() => import('./Rocket')) // /rocket: hidden Lottie demo
const PassPage = lazy(() => import('./pass/PassPage')) // /pass: QR code lands here (sign up)
const PosterPage = lazy(() => import('./pass/PosterPage')) // /p/:id: shareable poster
const ConcertPage = lazy(() => import('./concert/ConcertPage')) // /concert: live virtual venue (AWS WebSocket)
const HologramGallery = lazy(() => import('./pass/HologramGallery')) // /holograms: hidden procedural gallery

function route() {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/lab') return <StyleLab />
  if (path === '/rocket') return <Rocket />
  if (path === '/pass') return <PassPage />
  if (path === '/concert') return <ConcertPage />
  if (path === '/holograms') return <HologramGallery />
  const poster = path.match(/^\/p\/([\w-]+)$/)
  if (poster) return <PosterPage id={poster[1]} />
  return null
}

export default function App() {
  const page = route()
  return page ? <Suspense fallback={<div className="min-h-dvh bg-[#05030f]" />}>{page}</Suspense> : <Landing />
}
