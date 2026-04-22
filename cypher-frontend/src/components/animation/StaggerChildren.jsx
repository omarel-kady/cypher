/* ═══════════════════════════════════════════════════════════
   StaggerChildren — Orchestrated child animations
   ═══════════════════════════════════════════════════════════
   Wraps children and staggers their entrance animations
   using Framer Motion's variant orchestration.

   Usage:
     <StaggerChildren>
       <StaggerChildren.Item>Card 1</StaggerChildren.Item>
       <StaggerChildren.Item>Card 2</StaggerChildren.Item>
       <StaggerChildren.Item>Card 3</StaggerChildren.Item>
     </StaggerChildren>

   Props (container):
     staggerDelay   — delay between children (default: 0.08)
     delayStart     — initial delay before stagger starts (default: 0)
     className      — forwarded to wrapper
     style          — forwarded to wrapper
     as             — wrapper element (default: 'div')

   Props (item):
     className      — forwarded to item wrapper
     style          — forwarded to item wrapper
   ─────────────────────────────────────────────────────────── */

import { motion } from 'framer-motion';

/* ── Variants ── */
const containerVariants = (staggerDelay, delayStart) => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: staggerDelay,
      delayChildren: delayStart,
    },
  },
});

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.96,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1], // expo out
    },
  },
};

/* ── Container ── */
function StaggerChildren({
  children,
  staggerDelay = 0.08,
  delayStart = 0,
  className = '',
  style = {},
  as = 'div',
}) {
  const MotionComponent = motion[as] || motion.div;

  return (
    <MotionComponent
      className={className}
      style={style}
      variants={containerVariants(staggerDelay, delayStart)}
      initial="hidden"
      animate="visible"
    >
      {children}
    </MotionComponent>
  );
}

/* ── Item ── */
function StaggerItem({ children, className = '', style = {} }) {
  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform, opacity', ...style }}
      variants={itemVariants}
    >
      {children}
    </motion.div>
  );
}

StaggerChildren.Item = StaggerItem;

export default StaggerChildren;
