import { lazy, Suspense } from 'react'
import Landing from './landing/Landing'

// Hidden pages (not linked anywhere), lazy-loaded so they don't weigh down the main app.
const StyleLab = lazy(() => import('./lab/StyleLab')) // /lab: UI style lab
const Rocket = lazy(() => import('./Rocket')) // /rocket: Lottie demo

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/lab' || path === '/rocket') {
    return <Suspense fallback={null}>{path === '/lab' ? <StyleLab /> : <Rocket />}</Suspense>
  }
  return <Landing />
}
