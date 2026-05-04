/* ═══════════════════════════════════════════════════════════
   StaggerChildren — Orchestrated child animations
   ═══════════════════════════════════════════════════════════
   Refactored to use Native CSS animations instead of Framer Motion.
   ─────────────────────────────────────────────────────────── */

import React from 'react';

function StaggerChildren({
  children,
  className = '',
  style = {},
  as: Component = 'div',
  ...props
}) {
  return (
    <Component className={className} style={style} {...props}>
      {children}
    </Component>
  );
}

function StaggerItem({ children, className = '', style = {}, as: ItemComponent = 'div' }) {
  return (
    <ItemComponent
      className={`reveal-up ${className}`}
      style={{ willChange: 'transform, opacity', ...style }}
    >
      {children}
    </ItemComponent>
  );
}

StaggerChildren.Item = StaggerItem;

export default StaggerChildren;
