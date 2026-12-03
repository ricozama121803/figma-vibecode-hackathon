import { DotLottieReact, setWasmUrl } from '@lottiefiles/dotlottie-react'
import { useReducedMotion } from 'motion/react'

// Serve the Lottie engine ourselves instead of from a CDN, so the demo works on flaky Wi-Fi.
// (Copied from node_modules/@lottiefiles/dotlottie-web/dist; re-copy if that package is upgraded.)
setWasmUrl('/lottie/dotlottie-player.wasm')

/** Hidden /rocket page: just a looping Lottie animation, centered. (Rocket launch from LottieFiles, served locally from /public.) */
export default function Rocket() {
  const reduceMotion = useReducedMotion()

  return (
    <main className="grid min-h-dvh place-items-center bg-white p-6">
      <DotLottieReact
        src="/lottie/rocket.lottie"
        loop
        autoplay={!reduceMotion}
        className="aspect-square w-full max-w-[min(80vw,80dvh)]"
        aria-label="Animated rocket launching"
        role="img"
      />
    </main>
  )
}
