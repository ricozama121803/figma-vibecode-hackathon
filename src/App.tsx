import { lazy, Suspense } from 'react'
import Landing from './landing/Landing'

// Lazy-loaded routes keep the landing page fast.
const StyleLab = lazy(() => import('./lab/StyleLab')) // /lab: hidden UI style lab
const Rocket = lazy(() => import('./Rocket')) // /rocket: hidden Lottie demo
const ConcertPage = lazy(() => import('./concert/ConcertPage')) // /concert: join a concert by code
const RoomPage = lazy(() => import('./concert/RoomPage')) // /c/:code: a concert's live room (AWS WebSocket)
const DjPage = lazy(() => import('./dj/DjPage')) // /dj: DJ account + create concerts

function route() {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/lab') return <StyleLab />
  if (path === '/rocket') return <Rocket />
  if (path === '/concert') return <ConcertPage />
  if (path === '/dj') return <DjPage />
  const room = path.match(/^\/c\/([A-Za-z0-9]{4,8})$/)
  if (room) return <RoomPage code={room[1]} />
  return null
}

export default function App() {
  const page = route()
  return page ? <Suspense fallback={<div className="min-h-dvh bg-[#05030f]" />}>{page}</Suspense> : <Landing />
}
