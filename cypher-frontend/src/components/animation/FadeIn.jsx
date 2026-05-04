/* ═══════════════════════════════════════════════════════════
   FadeIn — Simple mount animation
   ═══════════════════════════════════════════════════════════
   Refactored to use Native CSS animations instead of Framer Motion.
   ─────────────────────────────────────────────────────────── */

import React from 'react';

export default function FadeIn({
  children,
  direction = 'up',
  className = '',
  style = {},
  as: Component = 'div',
  ...props
}) {
  const revealClass = direction === 'down' ? 'reveal-down' : 'reveal-up';

  return (
    <Component
      className={`${revealClass} ${className}`}
      style={{ willChange: 'transform, opacity', ...style }}
      {...props}
    >
      {children}
    </Component>
  );
}
