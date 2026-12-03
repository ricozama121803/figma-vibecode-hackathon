import { setWasmUrl } from '@lottiefiles/dotlottie-react'

// Serve the Lottie engine ourselves instead of from a CDN, so the demo works on flaky Wi-Fi.
// (Copied from node_modules/@lottiefiles/dotlottie-web/dist; re-copy if that package is upgraded.)
setWasmUrl('/lottie/dotlottie-player.wasm')

export { DotLottieReact } from '@lottiefiles/dotlottie-react'
