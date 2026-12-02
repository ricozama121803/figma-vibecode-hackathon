import { type FormEvent, type ReactNode, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/** Same login behavior for every style, so only the look changes. */
export function useLoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const isReady = email.trim() !== '' && password !== ''

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isReady) setSubmitted(true)
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    togglePassword: () => setShowPassword((shown) => !shown),
    isReady,
    submitted,
    dismiss: () => setSubmitted(false),
    onSubmit,
  }
}

export const easeOut = [0.22, 1, 0.36, 1] as const

export function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      {open ? (
        <>
          <path
            d="M3 12s3.4-6.5 9-6.5 9 6.5 9 6.5-3.4 6.5-9 6.5S3 12 3 12Z"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </>
      ) : (
        <path
          d="m4 4 16 16M10.5 6A8.6 8.6 0 0 1 12 5.9c5.6 0 9 6.1 9 6.1a15 15 0 0 1-2.6 3.3M6.3 7.4A15.1 15.1 0 0 0 3 12s3.4 6.1 9 6.1c1 0 1.9-.2 2.7-.5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      )}
    </svg>
  )
}

export function MailIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4 6.5h16v11H4v-11Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="m5 7.5 7 5 7-5" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M7 10V8a5 5 0 0 1 10 0v2M5 10h14v10H5V10Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

export function ArrowIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m9 6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  )
}

/** Entrance helper: fade + rise (fade only for reduced motion). Spread onto a motion element. */
export function useRise() {
  const still = useReducedMotion() ?? false
  return (delay = 0, distance = 14) => ({
    initial: { opacity: 0, y: still ? 0 : distance },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: easeOut, delay },
  })
}

/** Success toast shared by the simpler styles. Positioned above the style switcher. */
export function Toast({
  show,
  onClose,
  className = '',
  closeClassName = '',
  closeLabel = 'Close',
  children,
}: {
  show: boolean
  onClose: () => void
  className?: string
  closeClassName?: string
  closeLabel?: string
  children: ReactNode
}) {
  const still = useReducedMotion() ?? false
  return (
    <div aria-live="polite" role="status">
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: still ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: still ? 0 : 16 }}
            transition={{ type: 'spring', duration: 0.3, bounce: 0.2 }}
            className={`fixed bottom-24 right-5 z-20 flex items-center gap-3 ${className}`}
          >
            {children}
            <button type="button" onClick={onClose} className={`cursor-pointer ${closeClassName}`}>
              {closeLabel}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
