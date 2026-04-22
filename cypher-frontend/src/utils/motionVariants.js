// Shared Framer Motion presets for consistent animations across the entire app.
// Import what you need: import { fadeUp, staggerContainer } from '../../utils/motionVariants'

/* ─── Page-level transitions (used in layout wrappers) ─── */
export const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
  exit:    { opacity: 0, y: -6, transition: { duration: 0.15, ease: 'easeIn' } },
}

/* ─── Scroll-reveal primitives ─── */
export const fadeUp = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.38, ease: 'easeOut' } },
}

export const fadeIn = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.32, ease: 'easeOut' } },
}

export const slideLeft = {
  hidden:  { opacity: 0, x: -24 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

export const slideRight = {
  hidden:  { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

export const scaleIn = {
  hidden:  { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: 'easeOut' } },
}

/* ─── Stagger containers ─── */
// Wrap a list of staggerItem children with this
export const staggerContainer = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}

// Faster stagger for dense grids
export const staggerContainerFast = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.04 } },
}

export const staggerItem = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
}

/* ─── Helpers ─── */
// Build a custom fadeUp with an explicit delay
export function withDelay(variant, delay) {
  return {
    ...variant,
    visible: {
      ...variant.visible,
      transition: { ...(variant.visible?.transition ?? {}), delay },
    },
  }
}

// Viewport options for whileInView — use once:true so cards don't re-animate
export const viewportOnce = { once: true, margin: '-60px' }
export const viewportLazy  = { once: true, margin: '-120px' }
