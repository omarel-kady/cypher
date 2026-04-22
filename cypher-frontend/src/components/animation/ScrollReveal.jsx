/* ═══════════════════════════════════════════════════════════
   ScrollReveal — Animate elements on viewport entry
   ═══════════════════════════════════════════════════════════
   Uses Intersection Observer (no heavy libraries).
   Triggers animation ONCE — the element stays visible
   after being revealed.

   Props:
     direction  — 'up' | 'down' | 'left' | 'right' | 'scale'  (default: 'up')
     delay      — seconds delay before animation starts         (default: 0)
     duration   — seconds for the animation                     (default: 0.7)
     distance   — pixels for the translate offset               (default: 30)
     threshold  — 0–1 intersection ratio to trigger             (default: 0.15)
     once       — animate only once                             (default: true)
     className  — forwarded to wrapper div
     style      — forwarded to wrapper div
     as         — wrapper element type                          (default: 'div')
   ─────────────────────────────────────────────────────────── */

import { useRef, useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';

/* ── Direction → initial transform map ── */
function getInitialTransform(direction, distance) {
  switch (direction) {
    case 'down':  return { y: -distance, x: 0, scale: 1 };
    case 'left':  return { x: distance,  y: 0, scale: 1 };
    case 'right': return { x: -distance, y: 0, scale: 1 };
    case 'scale': return { x: 0, y: 0, scale: 0.92 };
    case 'up':
    default:      return { y: distance, x: 0, scale: 1 };
  }
}

export default function ScrollReveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.7,
  distance = 30,
  threshold = 0.15,
  once = true,
  className = '',
  style = {},
  as = 'div',
}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, once]);

  const initial = useMemo(
    () => ({ opacity: 0, ...getInitialTransform(direction, distance) }),
    [direction, distance]
  );

  const animate = isVisible
    ? { opacity: 1, x: 0, y: 0, scale: 1 }
    : initial;

  /* Use motion[as] for flexibility (div, section, article…) */
  const MotionComponent = motion[as] || motion.div;

  return (
    <MotionComponent
      ref={ref}
      className={className}
      style={{ willChange: 'transform, opacity', ...style }}
      initial={initial}
      animate={animate}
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
