/* ═══════════════════════════════════════════════════════════
   FadeIn — Simple mount animation
   ═══════════════════════════════════════════════════════════
   Animates an element in on mount with:
     • fade (opacity 0 → 1)
     • slide-up (translateY 20px → 0)
     • slight scale (0.96 → 1)

   Props:
     delay      — seconds before animation starts   (default: 0)
     duration   — animation duration in seconds      (default: 0.6)
     direction  — 'up' | 'down' | 'left' | 'right'  (default: 'up')
     distance   — translate distance in px           (default: 20)
     className  — forwarded
     style      — forwarded
     as         — element type                       (default: 'div')
   ─────────────────────────────────────────────────────────── */

import { motion } from 'framer-motion';

function getOffset(direction, distance) {
  switch (direction) {
    case 'down':  return { y: -distance };
    case 'left':  return { x: distance };
    case 'right': return { x: -distance };
    case 'up':
    default:      return { y: distance };
  }
}

export default function FadeIn({
  children,
  delay = 0,
  duration = 0.6,
  direction = 'up',
  distance = 20,
  className = '',
  style = {},
  as = 'div',
}) {
  const MotionComponent = motion[as] || motion.div;
  const offset = getOffset(direction, distance);

  return (
    <MotionComponent
      className={className}
      style={{ willChange: 'transform, opacity', ...style }}
      initial={{ opacity: 0, scale: 0.96, ...offset }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1], // expo out
      }}
    >
      {children}
    </MotionComponent>
  );
}
