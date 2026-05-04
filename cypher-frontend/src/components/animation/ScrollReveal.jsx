/* ═══════════════════════════════════════════════════════════
   ScrollReveal — Animate elements on scroll / viewport entry
   ═══════════════════════════════════════════════════════════
   Uses Native CSS Scroll-Driven Animations where supported.
   Falls back to standard visibility if not.
   ─────────────────────────────────────────────────────────── */

import React from 'react';

export default function ScrollReveal({
  children,
  direction = 'up',
  className = '',
  style = {},
  as: Component = 'div',
  ...props
}) {
  // Map our directions to the CSS classes we defined in index.css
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
