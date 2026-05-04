/* ═══════════════════════════════════════════════════════════
   PageTransition — Reusable route transition wrapper
   ═══════════════════════════════════════════════════════════
   Refactored to remove Framer Motion. 
   ─────────────────────────────────────────────────────────── */

import React from 'react';

export default function PageTransition({
  transitionKey,
  className = '',
  children,
}) {
  return (
    <div key={transitionKey} className={`${className} reveal-up`}>
      {children}
    </div>
  );
}
