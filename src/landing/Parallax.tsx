import { useRef, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'

/**
 * Scroll parallax: children drift vertically at `speed` relative to the page as the element crosses the viewport.
 * Positive speed = moves up faster than scroll (feels closer); negative = lags (feels farther). Off for reduced motion.
 */
export default function Parallax({ speed = 1, rotate = 0, className = '', children }: { speed?: number; rotate?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [speed * 70, speed * -70])
  const r = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [rotate, -rotate])
  return (
    <motion.div ref={ref} style={{ y, rotate: r }} className={className}>
      {children}
    </motion.div>
  )
}
