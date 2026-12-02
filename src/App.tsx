import { lazy, Suspense } from 'react'
import Home from './Home'

// Hidden UI style lab at /lab (not linked anywhere). Lazy-loaded so it doesn't weigh down the main app.
const StyleLab = lazy(() => import('./lab/StyleLab'))

export default function App() {
  if (window.location.pathname.replace(/\/$/, '') === '/lab') {
    return (
      <Suspense fallback={null}>
        <StyleLab />
      </Suspense>
    )
  }
  return <Home />
}
