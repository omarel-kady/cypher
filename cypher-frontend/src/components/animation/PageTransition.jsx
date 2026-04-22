/* ═══════════════════════════════════════════════════════════
   PageTransition — Reusable route transition wrapper
   ═══════════════════════════════════════════════════════════
   Replaces the repeated AnimatePresence + motion.div pattern
   used in DashboardLayout and PublicLayout.

   Props:
     transitionKey  — unique key for the route (location.pathname)
     className      — forwarded to the motion wrapper
     children       — page content
     variant        — 'fade' | 'slideUp' | 'slideDown'    (default: 'slideUp')
   ─────────────────────────────────────────────────────────── */

import { AnimatePresence, motion } from 'framer-motion';

const variants = {
  slideUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit:    { opacity: 0, y: -8 },
  },
  slideDown: {
    initial: { opacity: 0, y: -12 },
    animate: { opacity: 1, y: 0 },
    exit:    { opacity: 0, y: 8 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit:    { opacity: 0 },
  },
};

export default function PageTransition({
  transitionKey,
  className = '',
  children,
  variant = 'slideUp',
}) {
  const v = variants[variant] || variants.slideUp;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={transitionKey}
        className={className}
        initial={v.initial}
        animate={v.animate}
        exit={v.exit}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
