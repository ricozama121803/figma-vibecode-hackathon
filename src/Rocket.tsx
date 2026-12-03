import { DotLottieReact } from './lib/lottie'
import { useReducedMotion } from 'motion/react'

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
