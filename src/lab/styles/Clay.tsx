import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react'

import { ArrowIcon, EyeIcon, LockIcon, MailIcon, easeOut, useLoginForm } from './shared'
import './clay.css'

/** Idle loops (float, shadow pulse, twinkle) from the design, driven by Motion. Off for reduced motion. */
function ClayMascot({ still }: { still: boolean }) {
  const loop = { duration: 3.5, ease: 'easeInOut', repeat: Infinity } as const
  const twinkle = (delay: number): HTMLMotionProps<'div'> =>
    still
      ? {}
      : {
          animate: { opacity: [0.5, 1], scale: [0.8, 1.12], rotate: [-8, 6] },
          transition: { duration: 2.4, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse', delay },
        }

  return (
    <div className="mascot-wrap" aria-hidden="true">
      <motion.div className="spark spark-one" {...twinkle(0)} />
      <motion.div className="spark spark-two" {...twinkle(1.2)} />
      <motion.div
        className="mascot"
        animate={still ? undefined : { y: [0, -10, 0], rotate: [-2, 2, -2] }}
        transition={loop}
      >
        <div className="mascot-shine" />
        <div className="mascot-face">
          <span className="eye" />
          <span className="eye" />
          <span className="smile" />
        </div>
        <div className="mascot-cheek cheek-left" />
        <div className="mascot-cheek cheek-right" />
      </motion.div>
      <motion.div
        className="mascot-shadow"
        animate={still ? undefined : { opacity: [0.9, 0.55, 0.9], scaleX: [1, 0.88, 1] }}
        transition={loop}
      />
    </div>
  )
}

export default function ClayStyle() {
  const { email, setEmail, password, setPassword, showPassword, togglePassword, isReady, submitted, dismiss, onSubmit } =
    useLoginForm()
  const reduceMotion = useReducedMotion() ?? false

  // Staggered entrance: fade + slide up (fade only for reduced motion).
  const item: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: easeOut } },
  }
  const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }

  return (
    <main className="clay-app">
      <header className="clay-nav">
        <a className="clay-brand" href="#" aria-label="Mello home">
          <span className="brand-bubble">
            <span />
            <span />
          </span>
          mello
        </a>
        <a className="nav-link" href="#">
          Need help?
        </a>
      </header>

      <motion.div className="clay-layout" initial="hidden" animate="show" variants={stagger}>
        <section className="welcome-panel">
          <motion.div className="welcome-copy" variants={stagger}>
            <motion.p className="kicker" variants={item}>
              Your happy workspace
            </motion.p>
            <motion.h1 variants={item}>
              Nice to see
              <br />
              you again!
            </motion.h1>
            <motion.p variants={item}>
              All your bright ideas, friendly faces, and favorite projects are right where you left
              them.
            </motion.p>
          </motion.div>
          <motion.div variants={item}>
            <ClayMascot still={reduceMotion} />
          </motion.div>
        </section>

        <section className="login-section" aria-labelledby="login-title">
          <motion.div
            className="login-card"
            variants={item}
            style={{
              background:
                'linear-gradient(145deg, rgba(255,255,255,0.96) 0%, #f8f5ff 48%, #eee9fa 100%)',
              borderRadius: '48px',
              boxShadow:
                'inset 7px 7px 12px rgba(255,255,255,0.95), inset -8px -9px 16px rgba(126,106,174,0.13), 0 3px 4px rgba(81,66,121,0.12), 16px 20px 28px rgba(91,78,134,0.24), 32px 38px 60px rgba(91,78,134,0.14), -14px -14px 28px rgba(255,255,255,0.78)',
            }}
          >
            <motion.div className="login-heading" initial="rest" whileHover="hover" animate="rest">
              <motion.div
                className="wave-icon"
                aria-hidden="true"
                variants={{
                  rest: { rotate: -4, y: 0 },
                  hover: reduceMotion ? { rotate: -4, y: 0 } : { rotate: 8, y: -2 },
                }}
                transition={{ duration: 0.25, ease: easeOut }}
              >
                <svg fill="none" viewBox="0 0 24 24">
                  <path
                    d="M7.2 12.7 5.8 8.8a1.4 1.4 0 0 1 2.6-1l1.2 3.1-1.8-5a1.5 1.5 0 0 1 2.8-1l1.7 4.7-1.5-4.2a1.5 1.5 0 1 1 2.8-1l1.6 4.4-.8-2.3a1.5 1.5 0 0 1 2.8-1l1.5 4c1.5 4.1-.6 7.8-4.3 9.1-3.8 1.4-7.6-.5-9.2-4.7l-.8-2.1a1.5 1.5 0 0 1 2.8-1Z"
                    fill="currentColor"
                  />
                </svg>
              </motion.div>
              <div>
                <h2 id="login-title">Welcome back</h2>
                <p>Sign in and let’s make something lovely.</p>
              </div>
            </motion.div>

            <form onSubmit={onSubmit}>
              <label className="clay-field">
                <span>Email address</span>
                <div className="input-shell">
                  <MailIcon />
                  <input
                    autoComplete="email"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    type="email"
                    value={email}
                  />
                </div>
              </label>

              <label className="clay-field">
                <span className="label-row">
                  <span>Password</span>
                  <a href="#">Forgot password?</a>
                </span>
                <div className="input-shell">
                  <LockIcon />
                  <input
                    autoComplete="current-password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Your password"
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                  />
                  <motion.button
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="eye-button"
                    onClick={togglePassword}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    transition={{ duration: 0.12 }}
                  >
                    <EyeIcon open={showPassword} />
                  </motion.button>
                </div>
              </label>

              <label className="remember-row">
                <input type="checkbox" />
                <span>Keep me signed in</span>
              </label>

              <motion.button
                className="clay-button"
                disabled={!isReady}
                type="submit"
                whileHover={isReady && !reduceMotion ? { y: -2 } : undefined}
                whileTap={isReady && !reduceMotion ? { y: 2, scale: 0.99 } : undefined}
                transition={{ duration: 0.16, ease: easeOut }}
              >
                <span>Sign in</span>
                <ArrowIcon />
              </motion.button>
            </form>

            <p className="join-copy">
              New to mello? <a href="#">Create your account</a>
            </p>
          </motion.div>
        </section>
      </motion.div>

      <div aria-live="polite" role="status">
        <AnimatePresence>
          {submitted && (
            <motion.div
              className="toast"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 24, scale: reduceMotion ? 1 : 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduceMotion ? 0 : 24, scale: reduceMotion ? 1 : 0.94 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
            >
              <span className="toast-check">✓</span>
              You’re all set!
              <button onClick={dismiss} type="button">
                Close
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}
